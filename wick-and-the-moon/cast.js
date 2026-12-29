// The cast: Wick (street lamp), the Moon, the houses, the chimney pots
import * as T from './engine/toon.js';
import { P, pieEye, brow, mouth, glove, shoe, hose, ribbon } from './engine/parts.js';
import { lerp, hash, clamp, TAU } from '/core/lib.js';
const { shape, stroke, fillOnly, ell, arc, spline, rr, quad, push, pop, translate, rotate, scale, transform } = T;

export function flame(x, y, k, t, seed = 0) {
  if (k <= .02) return;
  const f = Math.floor(t * 12), w = (hash(f * 1.7 + seed) - .5) * 14 * k, h = (1 + (hash(f * 2.3 + seed) - .5) * .16) * 66 * k, r = 19 * k;
  shape(spline([[x, y + 4 * k], [x - r, y - h * .16], [x - r * .72, y - h * .5], [x + w * .5, y - h * .74], [x + w, y - h], [x + r * .8 + w * .2, y - h * .5], [x + r, y - h * .16]], true, 6), { fill: P.white });
  fillOnly(spline([[x, y], [x - r * .5, y - h * .14], [x, y - h * .45], [x + r * .5, y - h * .14]], true, 6), P.light);
}
export function puff(x, y, u, n = 5, seed = 0, R = 60) { // scattered smoke, u 0..1
  if (u <= 0 || u >= .86) return;
  for (let i = 0; i < n; i++) { const a = hash(i * 3.1 + seed) * TAU, d = R * (.3 + hash(i + seed) * .9) * Math.sqrt(u), r = R * (.2 + hash(i * 7 + seed) * .22) * (1 - u) + 2; shape(ell(x + Math.cos(a) * d, y + Math.sin(a) * d * .7 - u * R * .6, r, r), { fill: P.pale }); }
}
// ---- Wick. Origin = ground between the feet; about 360 tall.
// feet [[x,y,ang]], arms {x,y,hand,ang,bend,front} in local space
export function wick(p) {
  const { x, y, k = 1, dir = 1, t = 0, lean = 0, sq = 1, drop = 0, fx = 0, lit = 1, fl = lit } = p;
  push(); translate(x, y); scale(k * dir, k);
  const feet = p.feet || [[-24, 0], [16, 0]], hy = -66 + drop, sx = 1 / Math.sqrt(sq);
  const up = (a, b) => { const c = Math.cos(lean), s = Math.sin(lean), X = a * sx, Y = b * sq; return [X * c - Y * s, hy + X * s + Y * c]; };
  const arm = (A, side) => { if (!A) return; const s = up(side * 17, -72), dx = A.x - s[0], dy = A.y - s[1]; hose(s, [A.x, A.y], A.bend ?? side * 24, 14); glove(A.x, A.y, A.ang ?? Math.atan2(dy, dx), A.hand || 'open', A.k || 1, { flip: side < 0 }); };
  const L = p.armL === null ? null : p.armL || { x: -74, y: -96 }, R = p.armR === null ? null : p.armR || { x: 74, y: -96 };
  feet.forEach((f, i) => { hose(up(i ? 11 : -11, 0), [f[0], f[1] - 12], (i ? -1 : 1) * (f[3] ?? 9), 14); shoe(f[0], f[1] - 2, 1, 1.12, f[2] || 0); });
  if (L && !L.front) arm(L, -1); if (R && !R.front) arm(R, 1);
  push(); translate(0, hy); rotate(lean); scale(sx, sq);
  // fluted post
  shape(spline([[-34, 6], [-30, -8], [-17, -18], [-15, -56], [-20, -88], [20, -88], [15, -56], [17, -18], [30, -8], [34, 6]], true, 5), { fill: P.dmid, shade: () => fillOnly(T.rect(6, -95, 40, 110), P.dark, { boil: 0 }) });
  stroke([[-4, -22], [-4, -80]], 3); stroke([[-27, -7], [27, -7]], 3);
  shape(rr(-32, -101, 64, 16, 7), { fill: P.dark });
  // milk-glass globe
  const G = [0, -158], face = lit > .5 ? P.white : P.mid;
  shape(ell(G[0], G[1], 66, 62), { fill: face, shade: () => { fillOnly(ell(G[0], G[1], 80, 74), lit > .5 ? P.light : P.dmid, { boil: 0 }); fillOnly(ell(G[0] - 13, G[1] - 9, 68, 64), face, { boil: 0 }); } });
  // cap and burner
  shape(spline([[-46, -205], [-30, -222], [-12, -230], [12, -230], [30, -222], [46, -205], [0, -199]], true, 5), { fill: P.dark });
  shape(rr(-9, -242, 18, 14, 4), { fill: P.dmid });
  flame(0, -240, fl, t, 1);
  if (p.smoke) puff(0, -262, p.smoke, 4, 3, 40);
  const e = p.eyes || {}, X = fx * 16, lid = { lidCol: face, ...e };
  pieEye(X - 21, G[1] - 10, 15, 23, { side: 1, ...lid }); pieEye(X + 21, G[1] - 10, 15, 23, { ...lid, side: -1 });
  if (p.brow) { brow(X - 23, G[1] - 44, 24, p.brow, -1); brow(X + 23, G[1] - 44, 24, p.brow, 1); }
  shape(ell(X * 1.35, G[1] + 14, 7 * (p.nose || 1), 6 * (p.nose || 1)), { fill: P.ink });
  mouth(X * 1.15, G[1] + 33, p.mw || 42, p.mouth || 'smile', { open: p.open });
  pop();
  if (L && L.front) arm(L, -1); if (R && R.front) arm(R, 1);
  pop();
}
export const wickFlame = (x, y, k = 1) => [x, y - 308 * k];

// ---- The Moon: a lamp too. Origin = centre.
export function moon(p) {
  const { x, y, R, t = 0, rot = 0, sq = 1, lit = 1, fl = lit } = p, u = R / 200;
  push(); translate(x, y); rotate(rot); scale(u / Math.sqrt(sq), u * sq);
  const face = lit > .5 ? P.white : '#89867E', sh = lit > .5 ? P.light : '#6F6D66';
  shape(rr(-34, -226, 68, 34, 10), { fill: P.dark }); shape(rr(-13, -246, 26, 22, 5), { fill: P.dmid });
  flame(0, -243, fl * 1.75, t, 5); if (p.smoke) puff(0, -285, p.smoke, 6, 8, 90);
  const cr = (a, b, r) => fillOnly(ell(a, b, r, r * .86), sh, { boil: .4 });
  const ck = p.cheek || 0;
  shape(ell(0, 0, 200 + ck * 22, 200), { fill: face, shade: () => { fillOnly(ell(0, 0, 260, 240), sh, { boil: 0 }); fillOnly(ell(-26, -20, 208 + ck * 22, 206), face, { boil: 0 }); cr(-128, -92, 22); cr(-150, -40, 11); cr(128, -108, 15); cr(-118, 112, 15); cr(148, 66, 12); cr(20, -160, 13); } });
  const fx = (p.fx || 0) * 40, fy = (p.fy || 0) * 24, e = { lidCol: face, ...(p.eyes || {}) };
  pieEye(fx - 54, fy - 48, 35, 53, { side: 1, ...e }); pieEye(fx + 54, fy - 48, 35, 53, { ...e, side: -1 });
  if (p.brow) { brow(fx - 58, fy - 122, 60, p.brow, -1); brow(fx + 58, fy - 122, 60, p.brow, 1); }
  if (p.lash !== 0 && !['squeeze', 'happy', 'shut'].includes(e.type)) for (const s of [-1, 1]) for (const a of [.35, .75]) { const c = [fx + s * (54 + Math.cos(a) * 35), fy - 48 - Math.sin(a) * 53]; stroke([c, [c[0] + s * 14, c[1] - 12]], 5); }
  if (p.mouth === 'kiss') { const X = fx - 78, Y = fy + 86; shape(spline([[X + 26, Y - 24], [X - 14, Y - 30], [X - 30, Y - 14], [X - 12, Y], [X - 28, Y + 14], [X - 12, Y + 29], [X + 24, Y + 20], [X + 8, Y]], true, 6), { fill: P.dmid }); }
  else mouth(fx, fy + 84, p.mw || 130, p.mouth || 'smile', { open: p.open });
  const n = p.nose || 1; shape(ell(fx * 1.2, fy + 24, 27 * n, 23 * n), { fill: lit > .5 ? P.pale : sh });
  pop();
}
export const moonNose = m => [m.x + (m.fx || 0) * 48 * m.R / 200, m.y + (24 + (m.fy || 0) * 24) * m.R / 200];

// ---- House: face in the windows; sways from the base
export function house(p) {
  const { x, y = 0, w, h, col = '#7C7972', sway = 0, sq = 1, lit = 1, roof = 'gable', t = 0 } = p, dk = '#55534E';
  push(); translate(x, y); transform(1, 0, -sway, 1, 0, 0); scale(1 / Math.sqrt(sq), sq);
  shape(T.rect(w * .2, -h - w * .5, w * .14, w * .4), { fill: dk });
  if (roof === 'gable') shape([[-w * .6, -h], [0, -h - w * .52], [w * .6, -h]], { fill: dk });
  if (roof === 'mansard') shape([[-w * .58, -h], [-w * .4, -h - w * .3], [w * .4, -h - w * .3], [w * .58, -h]], { fill: dk });
  shape(T.rect(-w / 2, -h, w, h + 20), { fill: col, shade: () => fillOnly(T.rect(w * .3, -h - 5, w * .3, h + 40), '#696660', { boil: 0 }) });
  if (roof === 'flat') shape(rr(-w * .56, -h - 16, w * 1.12, 26, 6), { fill: dk });
  for (const s of [-1, 1]) {
    const cx = s * w * .22, cy = -h * .72, ew = w * .135, eh = w * .2;
    shape(rr(cx - ew * 1.35, cy - eh * 1.3, ew * 2.7, eh * 2.6, 6), { fill: lit ? P.pale : P.dark });
    if (lit) pieEye(cx, cy, ew, eh, { lwk: .7, side: -s, ...(p.eyes || {}) }); else stroke(arc(cx, cy, ew * .8, eh * .35, .3, Math.PI - .3, 8), 4, { line: P.light });
    shape(rr(cx - ew * 1.6, cy + eh * 1.3, ew * 3.2, 9, 3), { fill: dk });
  }
  mouth(0, -h * .72 + w * .42, w * .38, p.mouth || 'smile', { open: p.open });
  pop();
}
// ---- Chimney pot dancer
export function pot(p) {
  const { x, y, k = 1, sq = 1, kick = 0, lean = 0, eyes = {}, col = P.light } = p;
  push(); translate(x, y); scale(k);
  hose([-14, -52], [-22 - Math.max(0, -kick) * 46, -12 - Math.max(0, -kick) * 34], 7, 12); hose([14, -52], [22 + Math.max(0, kick) * 46, -12 - Math.max(0, kick) * 34], -7, 12);
  shoe(-22 - Math.max(0, -kick) * 46, -2 - Math.max(0, -kick) * 34, -1, 1, Math.max(0, -kick) * .5); shoe(22 + Math.max(0, kick) * 46, -2 - Math.max(0, kick) * 34, 1, 1, -Math.max(0, kick) * .5);
  const hy = p.hands ?? -70;
  hose([-36, -100], [-78, hy], 18, 12); glove(-78, hy, hy < -100 ? -2 : 2.4, 'open', .85, { flip: 1 }); hose([36, -100], [78, hy], -18, 12); glove(78, hy, hy < -100 ? -1.1 : .7, 'open', .85);
  translate(0, -48); rotate(lean); scale(1 / Math.sqrt(sq), sq);
  shape(spline([[-34, 4], [-38, -10], [-46, -84], [-42, -112], [42, -112], [46, -84], [38, -10], [34, 4]], true, 5), { fill: col, shade: () => fillOnly(T.rect(16, -130, 60, 150), P.mid, { boil: 0 }) });
  shape(rr(-54, -128, 108, 24, 9), { fill: P.dmid }); shape(rr(-46, 0, 92, 12, 5), { fill: P.dmid });
  pieEye(-17, -72, 13, 20, { lidCol: col, side: 1, ...eyes }); pieEye(17, -72, 13, 20, { lidCol: col, ...eyes, side: -1 }); mouth(0, -34, 36, p.mouth || 'grin');
  pop();
}
