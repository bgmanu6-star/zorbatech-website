// Every shot: camera, staging, acting. b = beat inside the section; T2 = time on twos.
import * as T from './engine/toon.js';
import { P, pieEye, glove, ribbon, hose } from './engine/parts.js';
import { drawBG, camBase } from './engine/bg.js';
import { fatTitle } from './engine/ui.js';
import { paintTown, paintSky } from './sets.js';
import { flame, puff, wick, moon, moonNose, house, pot } from './cast.js';
import { STEPS, at, where } from './timeline.js';
import { clamp, lerp, hash, TAU } from '/core/lib.js';
const { shape, fillOnly, ell, rr, rect, spline, stroke } = T;
// sets are painted the first time a shot needs them
const PAINT = { town: paintTown, moonSky: () => paintSky(-900, -700, 900, 700, 71, 40, false), climbSky: () => paintSky(-800, -1250, 1900, 640, 81, 80), tall: () => paintSky(-900, -3000, 900, 560, 91, 98) }, SETS = {};
const set = n => { if (!SETS[n]) { SETS[n] = PAINT[n](); T.init(MAIN); } return SETS[n]; };
let MAIN; export function init(cv) { MAIN = cv; }

const sgOf = n => { set(n); return T.g; };
const ss = u => u * u * (3 - 2 * u);
// keyframes [beat, value, ease?]; ease describes the move INTO that key: 's' snap out, 'b' overshoot, default smooth
export function K(b, k) {
  if (b <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (b < k[i][0]) { let u = (b - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); const e = k[i][2]; u = e === 's' ? 1 - (1 - u) ** 3 : e === 'b' ? 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2 : e === 'l' ? u : ss(u); return lerp(k[i - 1][1], k[i][1], u); }
  return k[k.length - 1][1];
}
const pick = (b, k) => { let v = k[0][1]; for (const q of k) if (b >= q[0] - 1e-6) v = q[1]; return v; }; // held acting poses
const beatC = b => Math.cos(b * TAU);
const breathe = (b, a = .055) => 1 + a * beatC(b);
const spring = (b, b0, a = .3, k = 2.6) => b < b0 ? 0 : a * Math.exp(-(b - b0) * k) * Math.cos((b - b0) * 9);
const setCam = c => T.BASE.splice(0, 6, ...camBase(c));
let G; const start = (cam, t) => { setCam(cam); T.frame(t); };

function dim(a, holes) { // night overlay with pools of light; holes [[x,y,r]] in world space
  if (a <= .01) return;
  const c = dim.cv ||= Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 }), g = c.getContext('2d');
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 1920, 1080); g.fillStyle = `rgba(10,10,12,${a})`; g.fillRect(0, 0, 1920, 1080); g.globalCompositeOperation = 'destination-out';
  for (const [x, y, r] of holes || []) { if (r <= 0) continue; const [X, Y] = T.tx(x, y), q = r * T.zoom(), gr = g.createRadialGradient(X, Y, q * .2, X, Y, q); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(.6, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(X - q, Y - q, 2 * q, 2 * q); }
  T.g.setTransform(1, 0, 0, 1, 0, 0); T.g.drawImage(c, 0, 0);
}
function halo(m, a = 1) { for (const [k, o] of [[1.75, .1], [1.42, .14], [1.18, .16]]) fillOnly(ell(m.x, m.y, m.R * k, m.R * k), `rgba(255,253,245,${o * a})`, { boil: .5 }); }
function shadow(x, y, w) { fillOnly(ell(x, y, w, w * .16), 'rgba(14,13,12,.35)'); }
const moonLight = a => { if (a > 0) T.screenRect('#FFFDF5', a * .06); };

const ROW = [[-610, 230, 330, 'mansard', '#77746D'], [-370, 190, 420, 'gable', '#827F77'], [-120, 210, 300, 'flat', '#6F6C65'], [110, 180, 360, 'gable', '#7D7A72'], [340, 220, 290, 'mansard', '#75726B'], [590, 220, 390, 'gable', '#827F77']];
function houses(b, o = {}) { // breathing row; o.freeze stops it
  const amp = o.amp ?? .035, bb = o.freeze ? .25 : b;
  ROW.forEach(([x, w, h, roof, col], i) => house({ x, y: -60, w, h, roof, col, sq: 1 + amp * beatC(bb), sway: (o.sway ?? .05) * Math.sin(bb * Math.PI), lit: o.lit ? o.lit(i) : 1, eyes: o.eyes ? o.eyes(i) : { lx: Math.sin(bb * Math.PI) * .6, ly: 0 }, mouth: o.mouth || 'smile', open: o.open }));
}
// dance step: alternate feet, one per beat
function danceFeet(b, a = 1) { const s = Math.floor(b) % 2, u = b % 1, h = Math.sin(Math.min(1, u * 1.4) * Math.PI) * 34 * a; return s ? [[-26, 0], [22 + h * 1.1, -h, -h * .012]] : [[-30 - h * 1.1, -h, h * .008], [18, 0]]; }

// 1. Iris on one eye -> the Moon's face -> title
function open(b, t, cb) {
  const cam = { x: 0, y: 0, z: 1 }; drawBG(sgOf('moonSky'), set('moonSky'), cam, 0); start(cam, t);
  const m = { x: 0, y: -120 + K(b, [[0, 0], [12, 0]]), R: 225, t, sq: b > 3 ? breathe(b, .03) : 1, rot: b > 4 ? Math.sin(b * Math.PI) * .05 : 0, eyes: { lx: pick(b, [[0, 0], [1.2, -.8], [2, .8], [2.6, 0]]), ly: .1, lid: (b > .85 && b < 1.1) || (b > 1.55 && b < 1.8) || (b > 8 && b < 8.25) ? 1 : 0 }, mouth: b < 3 ? 'smile' : 'beam', open: .5 + .12 * beatC(b) };
  halo(m); moon(m);
  // iris follows the eye through the camera
  const [ex, ey] = T.tx(-61, -174), [mx, my] = [960, 520], u = K(cb, [[2.1, 0], [3.9, 1]]), r = K(cb, [[0, 0], [.7, 74, 'b'], [2.1, 74], [3.9, 1150]]);
  if (r < 1100) { const g = T.g; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#050505'; g.beginPath(); g.rect(0, 0, 1920, 1080); g.arc(lerp(ex, mx, u), lerp(ey, my, u), Math.max(0, r), 0, TAU, true); g.fill(); }
  const words = [['Wick', 4], ['and', 4.5], ['the', 5], ['Moon', 5.5]]; let n = 0;
  if (cb >= 4) {
    const shown = words.filter(w => cb >= w[1]).length, txt = 'Wick and the Moon', cut = [4, 8, 12, 17][shown - 1];
    fatTitle(T.g, txt, 960, 850, 112, { bounce: i => i >= cut ? 4000 : -16 * Math.max(0, Math.sin((b - i * .09) * TAU)) - 40 * Math.max(0, 1 - (cb - words[i < 5 ? 0 : i < 9 ? 1 : i < 13 ? 2 : 3][1]) * 3) });
    if (cb >= 6) { const g = T.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.font = '40px Limelight'; g.textAlign = 'center'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = P.ink; g.fillStyle = P.white; const s = 'A LITTLE LIGHT MUSIC'; g.strokeText(s, 960, 985); g.fillText(s, 960, 985); g.restore(); }
  }
}
// 2. Tilt from the Moon down to the dancing roof
const TM = { x: 420, y: -600, R: 122 };
function townDance(b, t, cb, big = false) {
  const cam = big ? { x: 0, y: K(cb, [[0, -190], [4, -345]]), z: K(cb, [[0, 1.75], [4, 1.03]]) } : { x: K(cb, [[0, 330], [4, 0]]), y: K(cb, [[0, -640], [4, -345]]), z: K(cb, [[0, 1.75], [4, 1.04]]) };
  drawBG(sgOf('town'), set('town'), cam, big ? .025 * beatC(b) : .008 * beatC(b), -60); start(cam, t);
  const m = { ...TM, R: big ? 140 : TM.R, t, y: big ? -575 : TM.y, sq: breathe(b, .045), rot: Math.sin(b * Math.PI) * .14, fx: -.4, fy: .5, eyes: big ? { type: 'happy' } : { lx: -.5, ly: .6 }, mouth: 'beam', open: .5 + .15 * beatC(b), fl: 1 + .1 * beatC(b) };
  halo(m, .9); moon(m);
  houses(b, big ? { amp: .07, sway: .12, mouth: 'beam', eyes: () => Math.floor(b / 2) % 2 ? { type: 'happy' } : { lx: Math.sin(b * Math.PI) } } : {});
  // light shaft falls on Wick
  fillOnly([[m.x - 130, m.y + 20], [m.x + 20, m.y + 120], [150, 40], [-230, 40]], 'rgba(255,253,245,.12)');
  const final = big && cb >= 9;
  const pt = (x, i, k) => { shadow(x, 6, 60 * k); pot({ x, y: 4, k, sq: final ? 1.05 : breathe(b + .03 * i, big ? .1 : .06), kick: final ? 0 : (Math.floor(b) % 2 ? 1 : -1) * Math.sin((b % 1) * Math.PI) * (big ? 1 : .6), lean: final ? 0 : Math.sin(b * Math.PI) * .12, hands: final ? -190 : big ? -110 + 50 * beatC(b / 2) : -80, eyes: { lx: Math.sin(b * Math.PI) * .7, type: final ? 'happy' : 'open' } }); };
  pt(-500, 0, 1.05); if (big) pt(-290, 1, 1); pt(520, 2, 1.05); if (big) pt(310, 3, 1);
  shadow(0, 6, 78);
  const jump = big && cb >= 7 && cb < 9 ? Math.abs(Math.sin((b - 7) * Math.PI)) * 90 : 0, sw = Math.sin(b * Math.PI);
  wick({ x: 0, y: 6 - jump, k: big ? 1.12 : 1.05, t, sq: final ? 1.06 : breathe(b, big ? .1 : .07), lean: final ? 0 : sw * .13, drop: 6 - 6 * beatC(b), feet: final ? [[-40, 0], [34, 0]] : jump ? [[-60, -10, .3], [60, -10, -.3]] : danceFeet(b, big ? 1.4 : 1), fl: 1 + .2 * beatC(b), eyes: big ? { type: 'happy' } : { lx: .5 + .3 * sw, ly: -.7 }, mouth: 'beam', open: .5, fx: sw * .5,
    armL: final ? { x: -118, y: -270, hand: 'open' } : { x: -92 - 18 * sw, y: -130 - 90 * sw, hand: 'wave' }, armR: final ? { x: 118, y: -270, hand: 'open' } : { x: 92 - 18 * sw, y: -130 + 90 * sw, hand: 'wave' } });
}
// lettering for the sneeze
const word = (s, x, y, size, b, b0, len) => { if (b >= b0 && b < b0 + len) { const u = Math.min(1, (b - b0) * 4), k = b < b0 + .25 ? .6 + .55 * u : 1; fatTitle(T.g, s, x, y, size * k, { bounce: i => (hash(i + Math.floor(b * 6)) - .5) * size * .05 }); } };
function sneezeFace(b, a1, a2, stop, go) { // shared acting curve
  if (b < a1 - .3) return { mouth: 'smile' };
  if (b < a2 - .35) return { mouth: 'o', mw: 150, eyes: { lid: .5, lx: 0, ly: .5 }, brow: 'up', sq: 1 + K(b, [[a1 - .3, 0], [a1 + .4, .07, 'b'], [a2 - .35, .01]]), nose: 1 + .12 * Math.sin(b * 40) };
  if (b < stop) return { mouth: 'yawn', mw: 170, eyes: { lid: .75, ly: .6 }, brow: 'up', sq: 1 + K(b, [[a2 - .35, 0], [stop, .14, 'b']]), nose: 1.25 + .12 * Math.sin(b * 50) };
  return { mouth: 'yawn', mw: 185, eyes: { type: 'shut' }, brow: 'up', sq: 1.15, nose: 1.4 };
}
// 3. The sneeze
function sneeze(b, t, cb) {
  const sh = cb > 7 ? Math.exp(-(cb - 7) * 2.4) * 34 : 0, f = Math.floor(t * 24), cam = { x: (hash(f) - .5) * sh, y: -40 + (hash(f + 5) - .5) * sh, z: K(cb, [[0, 1.02], [6.5, 1.17], [7, 1.04, 's']]) };
  drawBG(sgOf('moonSky'), set('moonSky'), cam, 0); start(cam, t);
  const out = b >= 7, A = out ? { mouth: b < 7.7 ? 'open' : b < 8.8 ? 'flat' : 'wavy', mw: b < 7.7 ? 190 : 100, open: .75, eyes: b < 7.9 ? { type: 'squeeze' } : { type: 'wide', lx: 0, ly: b > 8.6 ? -1 : 0 }, brow: b > 8.4 ? 'sad' : null, sq: 1 - .24 * Math.exp(-(b - 7) * 1.7) * Math.cos((b - 7) * 7), nose: 1.2 } : sneezeFace(b, 2, 4, 6);
  const m = { x: 0, y: 50, R: 232, t, lit: out && b > 7.25 ? 0 : 1, fl: b < 6 ? 1 + .1 * beatC(b) : b < 7 ? 1.2 : Math.max(0, 1 - (b - 7) * 5), rot: b < 2 ? Math.sin(b * Math.PI) * .05 : b < 7 ? -.04 * (b - 2) / 4 : .08 * Math.exp(-(b - 7) * 2), smoke: out ? (b - 7.2) / 2.6 : 0, ...A };
  if (m.lit) halo(m); else dim(.45, []);
  moon(m);
  if (b < 6) { word('ah...', 1330, 230, 110, b, 2, 1.4); word('AH...', 560, 260, 150, b, 4, 1.8); }
  if (out && b < 9.4) { if (b < 8.3) for (let i = 0; i < 9; i++) { const a = lerp(.15, Math.PI - .15, i / 8), r0 = 260 + (b - 7) * 190, r1 = r0 + 130; stroke([[Math.cos(a) * r0, 130 + Math.sin(a) * r0 * .9], [Math.cos(a) * r1, 130 + Math.sin(a) * r1 * .9]], 9, { line: P.white }); } word('CHOO!', 960, 965, 185, b, 7, 1.9); }
}
// 4. Lights out; "me?"
function dark(b, t, cb) {
  const cu = cb >= 6, order = [2, 5, 0, 3, 1, 4], cnt = clamp(Math.floor((b - .2) / .8 + 1e-6), 0, 6), litH = i => order.indexOf(i) >= cnt + (b >= 4.8 ? 1 : 0) ? 1 : 0;
  const cam = cu ? { x: 0, y: -196, z: K(cb, [[6, 2.0], [14, 2.35]]) } : { x: 0, y: -345, z: 1.04 };
  drawBG(sgOf('town'), set('town'), cam, 0); start(cam, t);
  const m = { ...TM, t, lit: 0, eyes: { lid: .5, ly: .6 }, mouth: 'frown', brow: 'sad', fx: -.4, fy: .5 };
  moon(m); houses(0, { freeze: 1, lit: litH, mouth: 'o', eyes: () => ({ type: 'wide', lx: .2, ly: -.4 }) });
  dim(b < .1 ? .3 : cu ? .72 : .5 + cnt * .035, [[0, -270, 430]]);
  if (!cu) for (const x of [-500, 520]) { shadow(x, 6, 60); pot({ x, y: 4, k: 1.05, eyes: { type: 'wide' }, mouth: 'o', hands: -100, col: P.mid }); }
  shadow(0, 6, 78);
  const e = pick(b, [[0, { type: 'wide', ly: -.6, lx: .4 }], [6, { lx: 0, ly: 0 }], [7, { lx: -1, ly: .1 }], [8, { lx: 1, ly: .1 }], [9, { lx: .3, ly: -1 }], [10.4, { lx: 0, ly: 0, type: 'wide' }], [12.5, { lx: .3, ly: -.8 }], [13, { lx: 0, ly: 0, lid: .25 }]]);
  const pt = b >= 11 && b < 12.8;
  wick({ x: 0, y: 6, k: 1.05, t, sq: b < .3 ? 1.08 : cu ? (b > 10.4 && b < 10.8 ? .92 : 1 + .025 * beatC(b)) : 1, fl: cu ? (b > 13 ? 1.25 : .9) : .7, eyes: e, fx: pick(b, [[0, .2], [7, -1], [8, 1], [9, .2], [10.4, 0]]), lean: pick(b, [[0, 0], [7, -.05], [8, .05], [9, 0], [13, .04]]), brow: b < 13 ? (b > 6 ? 'up' : 'up') : 'angry', mouth: pick(b, [[0, 'o'], [6, 'flat'], [10.4, 'o'], [13, 'grin']]), mw: b > 13 ? 38 : 40,
    armL: b < 6 ? { x: -96, y: -165, hand: 'open' } : b >= 13 ? { x: -58, y: -92, hand: 'fist', ang: .4, bend: 34 } : { x: -70, y: -78, hand: 'open', ang: 1.8 },
    armR: b < 6 ? { x: 96, y: -165, hand: 'open' } : pt ? { x: K(b, [[11, 80], [11.3, 66, 'b']]), y: -128, hand: 'point', ang: Math.PI + .1, bend: 58, front: true } : b >= 13 ? { x: 92, y: K(b, [[13, -100], [13.4, -200, 'b']]), hand: 'fist', ang: -1.3, bend: 40 } : { x: 70, y: -78, hand: 'open', ang: 1.3 } });
}
// 5. The chimney stair: every step a note
const stepX = i => i * 170, stepY = i => -i * 92 - (i % 3 === 2 ? 14 : 0);
function stack(i, b, col) {
  const x = stepX(i), hit = b - (i + 1) + 1e-6, d = hit >= 0 ? 24 * Math.exp(-hit * 2.2) * Math.cos(hit * 8) : 0, y = stepY(i) + d, near = hit > -2.5 && hit < 2.5;
  shape(rect(x - 62, y + 30, 124, 1500), { fill: col, shade: () => { fillOnly(rect(x + 26, y, 60, 1600), '#5B5954', { boil: 0 }); for (let r = 0; r < 14; r++) { stroke([[x - 62, y + 76 + r * 46], [x + 62, y + 76 + r * 46]], 2.4, { line: '#4B4945' }); stroke([[x + (r % 2 ? 20 : -20), y + 76 + r * 46], [x + (r % 2 ? 20 : -20), y + 122 + r * 46]], 2.4, { line: '#4B4945' }); } } });
  shape(rr(x - 76, y, 152, 34, 8), { fill: P.light });
  const e = hit >= 0 && hit < .8 ? { type: 'squeeze' } : near ? { type: hit >= 0 ? 'happy' : 'wide', lx: hit < 0 ? -.8 : .8, ly: -.8 } : { type: 'shut' };
  if (e.type === 'wide') fillOnly(ell(x, y + 76, 1, 1), P.white);
  for (const s of [-1, 1]) { if (e.type !== 'wide') fillOnly(ell(x + s * 24, y + 74, 19, 24), P.light); pieEye(x + s * 24, y + 74, 14, 20, { side: -s, ...e }); }
}
function climb(b, t, cb) {
  const i = clamp(Math.floor(b), 0, STEPS), u = b - i, px = q => q <= 0 ? -190 : stepX(q - 1), py = q => q <= 0 ? 60 : stepY(q - 1), done = b >= STEPS;
  const cont = q => { const a = Math.floor(q), v = q - a; return [lerp(px(a), px(a + 1), v), lerp(py(a), py(a + 1), v)]; };
  const cq = Math.min(cb, STEPS), c0 = cont(Math.min(cq, STEPS - .001)), k = K(cb, [[0, 0], [2, 1]]), cam = { x: lerp(-60, c0[0] + 90, k), y: lerp(-190, c0[1] - 165, k), z: K(cb, [[0, 1.1], [3, 1.22], [16, 1.22], [20, 1.05]]) };
  // far sky moves slowly (parallax)
  drawBG(sgOf('climbSky'), set('climbSky'), { x: 60 + cam.x * .2, y: -80 + cam.y * .28, z: 1.05 }, 0); start(cam, t);
  let x, y; if (done) { x = px(STEPS); y = py(STEPS); } else { x = lerp(px(i), px(i + 1), ss(u)); y = lerp(py(i), py(i + 1), u) - Math.sin(u * Math.PI) * 74; }
  if (b < 1) stack(-1, 9, '#7F7C74');
  for (let j = Math.max(0, Math.floor(cam.x / 170) - 6); j < Math.min(STEPS, Math.floor(cam.x / 170) + 7); j++) stack(j, b, j % 2 ? '#7F7C74' : '#8A877F');
  dim(.52, [[x, y - 260, 460]]);
  const s = i % 2, air = done ? 0 : Math.sin(u * Math.PI), land = done ? .16 * Math.exp(-(b - 18) * 2) * Math.cos((b - 18) * 7) : .12 * Math.cos(u * TAU) * (i > 0 ? 1 : 0);
  const a = [-34 - 30 * air, -26 * air, .5 * air], c = [40 + 34 * air, -34 * air, -.4 * air];
  wick({ x, y: y + 2, k: .98, t, sq: 1 - land, lean: done ? 0 : .2, drop: done ? 0 : 10 * (1 - air), feet: done ? [[-26, 0], [18, 0]] : s ? [[a[0], c[1], a[2]], [c[0], a[1], c[2]]] : [a, c], fl: 1.05, eyes: done ? { lx: .4, ly: -1 } : { lx: .9, ly: -.4 }, fx: done ? .3 : .9, brow: done ? 'up' : 'angry', mouth: done ? 'o' : 'grin', mw: 40,
    armL: done ? { x: -80, y: -100 } : { x: -70 + 70 * (s ? air : -air), y: -120 - 30 * air, hand: 'fist' }, armR: done ? { x: 74, y: -262, hand: 'open', ang: -2.1, bend: 40, front: false } : { x: 80 - 50 * (s ? air : -air), y: -130 - 40 * air, hand: 'fist' } });
}
// 6. The stretch: one unbroken shot
const RM = { x: 130, y: -1990, R: 215 };
const topStack = () => { for (let r = 0; r < 1; r++) { shape(rect(-120, 34, 240, 900), { fill: '#8A877F', shade: () => { fillOnly(rect(60, 0, 90, 1000), '#64625C', { boil: 0 }); for (let q = 0; q < 12; q++) stroke([[-120, 84 + q * 50], [120, 84 + q * 50]], 2.6, { line: '#4B4945' }); } }); shape(rr(-146, 0, 292, 38, 9), { fill: P.light }); } };
// arm path: up through the sky, a lazy S, then over the Moon's head to the burner
const ARM = spline([[18, -150], [120, -230], [150, -420], [-60, -640], [-190, -880], [-20, -1120], [90, -1320], [-60, -1500], [-240, -1680], [-300, -1960], [-240, -2240], [-60, -2370], [70, -2330], [118, -2290]], false, 14);
const cum = ARM.reduce((a, p, i) => (a.push(i ? a[i - 1] + Math.hypot(p[0] - ARM[i - 1][0], p[1] - ARM[i - 1][1]) : 0), a), []), LEN = cum[cum.length - 1];
const along = d => { d = clamp(d, 0, LEN); let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const u = (d - cum[i - 1]) / (cum[i] - cum[i - 1]); return [lerp(ARM[i - 1][0], ARM[i][0], u), lerp(ARM[i - 1][1], ARM[i][1], u)]; };
const reachD = b => K(b, [[1, 130], [5, 1560], [6, 1600], [6.7, 130, 's'], [10.2, 130], [15.7, LEN - 12], [17, LEN - 12], [18.6, LEN - 760, 's']]);
function reach(b, t, cb) {
  const h = along(reachD(cb)), low = -215, follow = Math.min(low, h[1] + 60);
  const w = K(cb, [[.8, 0], [2, 1], [6, 1], [6.8, 0, 's'], [10.4, 0], [11.4, 1]]), end = K(cb, [[14, 0], [16.2, 1]]);
  const y = lerp(lerp(low, follow, w), RM.y - 45, end), z = K(cb, [[0, 1.2], [5, 1.0], [6, 1.0], [6.9, 1.2], [9, 1.62], [10.3, 1.5], [12, 1.0], [14, 1.0], [16, 1.12], [20, 1.2]]), sh = cb > 16 ? 16 * Math.exp(-(cb - 16) * 3) : 0, f = Math.floor(t * 24);
  const cam = { x: K(cb, [[0, 20], [14, 0], [16, 90]]) + (hash(f) - .5) * sh, y: y + (hash(f + 3) - .5) * sh, z };
  drawBG(sgOf('tall'), set('tall'), cam, 0); start(cam, t);
  const lit = b >= 16, held = b >= 9.8, d = reachD(b), hp = along(d);
  // sleepy cloud looks on
  const m = { ...RM, t, lit: lit ? 1 : 0, fl: lit ? 1 + spring(b, 16, .9, 1.5) : 0, sq: lit ? 1 + spring(b, 16, .13, 1.6) : 1 + .015 * beatC(b / 2), eyes: lit ? (b < 17.5 ? { type: 'wide' } : b < 18.2 ? { lid: 0, lx: -.6, ly: .7 } : { type: 'happy' }) : b < 14 ? { type: 'shut' } : { lid: .45, lx: -.6, ly: b > 15 ? -1 : .2 }, mouth: lit ? (b < 17.2 ? 'o' : 'beam') : 'frown', brow: lit ? null : 'sad', mw: 130 };
  dim(lit ? 0 : .5, held ? [[hp[0], hp[1] - 50, 430]] : [[0, -270, 480]]);
  if (lit) { halo(m, 1 + spring(b, 16, 1, 1)); if (b < 18) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .1, r0 = 330 + (b - 16) * 120, r1 = r0 + 90 + 40 * (i % 2); stroke([[m.x + Math.cos(a) * r0, m.y + Math.sin(a) * r0], [m.x + Math.cos(a) * r1, m.y + Math.sin(a) * r1]], 9, { line: P.white }); } }
  moon(m); topStack(); shadow(0, 4, 70);
  const low1 = d <= 131, strain = b > 4.6 && b < 6, grab = b >= 8.9 && b < 10.3, dimW = held;
  const tip = b > 1 && b < 6 || b > 10.4;
  wick({ x: 0, y: 2, k: 1.05, t, lit: dimW ? 0 : 1, fl: held ? 0 : b > 7 && b < 9.8 ? .85 : 1, sq: (tip ? 1.1 : 1) + (b > 6.6 && b < 8 ? spring(b, 6.65, -.24, 3) : 0) + .02 * beatC(b), lean: tip ? .06 : 0, feet: tip ? [[-22, 0, .3], [16, 0, .3]] : null, fx: .2,
    eyes: pick(b, [[0, { lx: .3, ly: -1 }], [4.6, { type: 'squeeze' }], [6, { type: 'wide', ly: -1 }], [7, { lid: .3, lx: 0, ly: .6 }], [7.8, { lx: 0, ly: -1 }], [8.5, { lx: .6, ly: -1 }], [9.3, { lx: 0, ly: -.2, lid: .2 }], [10.4, { lx: .4, ly: -1 }], [16, { type: 'happy' }]]), brow: b > 6 && b < 9.3 ? 'sad' : b < 6 ? 'up' : null, mouth: pick(b, [[0, 'smile'], [4.6, 'wavy'], [6, 'o'], [7, 'frown'], [8.5, 'flat'], [9.3, 'smile']]),
    armL: { x: b > 6.6 && b < 9 ? -52 : -78, y: b > 6.6 && b < 9 ? -66 : -100, hand: 'open', ang: b > 6.6 && b < 9 ? 1.8 : undefined },
    armR: low1 ? (grab ? { x: K(b, [[8.9, 74], [9.5, 34], [9.9, 34], [10.3, 116]]), y: K(b, [[8.9, -96], [9.5, -318], [9.9, -318], [10.3, -222]]), hand: 'grab', ang: -1.6, bend: 92, front: true } : b >= 10.3 ? { x: 116, y: -222, hand: 'grab', ang: -1.6, bend: 30, front: true } : b < 1 ? { x: 116, y: -222, hand: 'open', bend: 30 } : { x: 70, y: b > 6.6 ? -70 : -96, hand: 'open', ang: b > 6.6 ? 1.3 : undefined }) : null });
  const shake = strain ? (hash(Math.floor(t * 12)) - .5) * 14 : 0;
  if (!low1) { // the long arm, drawn in the world: over everything except the last curl, which passes behind the Moon's cap
    const n = Math.max(6, Math.round(d / 16)), pts = []; for (let i = 0; i <= n; i++) { const q = along(d * i / n); pts.push([q[0] + shake * i / n + Math.sin(i * .35 + b * 5) * 5 * Math.min(1, i / 12), q[1]]); }
    shape(ribbon(pts, 15, 15), { fill: P.ink, lw: 4.8 }); const a = pts[n - 2], c = pts[n], an = Math.atan2(c[1] - a[1], c[0] - a[0]);
    if (held && !lit) { flame(c[0] + Math.cos(an) * 26, c[1] + Math.sin(an) * 26 - 12, 1, t, 1); }
    glove(c[0], c[1], an, held && b < 17 ? 'grab' : strain || b < 6 ? 'open' : 'wave', 1.2);
  } else if (held) { const hx = b < 10.3 ? K(b, [[9.9, 34], [10.3, 116]]) : 116, hy = b < 10.3 ? K(b, [[9.9, -318], [10.3, -222]]) : -222; flame(hx * 1.05, hy * 1.05 - 24, 1, t, 1); }
}
// 7. The gift returned
function kiss(b, t, cb) {
  const cam = { x: K(cb, [[0, 60], [6, 45]]), y: K(cb, [[0, -270], [6, -235], [10, -250]]), z: K(cb, [[0, 1.12], [6, 1.42], [7, 1.3, 'b']]) };
  drawBG(sgOf('tall'), set('tall'), cam, 0); start(cam, t);
  const on = b >= 6.5, near = K(b, [[1, 0], [3.4, 1], [4.6, 1], [5.8, 2], [6.3, 2], [7, 1.1]]), near2 = near > 1 ? near - 1 : 0, n1 = Math.min(1, near);
  const m = { x: lerp(780, 330, n1) - near2 * 84, y: lerp(-760, -330, n1) + near2 * 14, R: 190, t, rot: lerp(0, -.12, n1) - near2 * .16, fx: K(b, [[4.8, -.75], [5.4, -1.8], [6.5, -1.8], [7, -.75]]), fy: .2, sq: b > 5.8 && b < 6.4 ? 1.06 : breathe(b, .02), eyes: pick(b, [[0, { lx: -.6, ly: .6 }], [4, { type: 'wide', lx: -1, ly: .1 }], [4.8, { lx: -1, ly: .4 }], [5.4, { type: 'shut' }], [6.5, { lx: -1, ly: .3 }], [7.3, { type: 'happy' }]]), brow: b >= 4 && b < 5.4 ? 'sad' : null, mouth: pick(b, [[0, 'smile'], [4, 'o'], [4.8, 'frown'], [5.3, 'kiss'], [6.5, 'beam']]), mw: b >= 5.3 && b < 6.5 ? 150 : 120, open: .5 };
  dim(.16, []); halo(m, .9);
  topStack(); shadow(0, 4, 74);
  const sad = !on, hop = b > 7.4 ? Math.abs(Math.sin((b - 7) * Math.PI)) * 46 : 0, br = b > 5.9 && b < 6.5;
  wick({ x: 0, y: 2 - hop, k: 1.05, t, lit: on ? 1 : 0, fl: on ? 1 + spring(b, 6.5, 1.1, 1.6) : 0, smoke: b < 2.5 ? b / 2.5 : 0, sq: on ? 1.02 + spring(b, 6.5, .22, 2) + .03 * beatC(b) : br ? .9 : .96 + .015 * beatC(b / 2), lean: sad ? (br ? -.1 : -.06) : Math.sin(b * Math.PI) * .08, drop: sad ? 8 : 0, fx: sad ? (b < 3.6 ? -.5 : .5) : .3,
    feet: hop > 5 ? [[-46, -6, .3], [44, -6, -.3]] : [[-24, 0], [16, 0]],
    eyes: on ? (b < 7.3 ? { type: 'wide', ly: -.6 } : { type: 'happy' }) : pick(b, [[0, { lid: .5, lx: -.4, ly: .8 }], [3.6, { lid: .35, lx: .9, ly: -.3 }], [5.9, { type: 'wide', lx: .8 }]]), brow: sad && b < 5.9 ? 'sad' : null, mouth: on ? (b < 7.3 ? 'o' : 'beam') : b < 3.6 ? 'frown' : b < 5.9 ? 'smile' : 'o', open: .5,
    armL: sad ? { x: -46, y: -50, hand: 'open', ang: 1.8, bend: -10 } : { x: -104, y: -230, hand: 'open' }, armR: sad ? { x: 44, y: -50, hand: 'open', ang: 1.4, bend: 10 } : { x: 88, y: -250, hand: 'open', bend: -20 } });
  moon(m);
  if (on && b < 9) { for (let i = 0; i < 4; i++) { const u = clamp((b - 6.5 - i * .3) / 1.6, 0, 1); if (u <= 0 || u >= 1) continue; const x = -60 - i * 34 + Math.sin(u * 7 + i) * 16, y = -330 - u * 170 - i * 14, r = 13 + 4 * (i % 2); shape(spline([[x, y + r * 1.3], [x - r * 1.3, y - r * .1], [x - r * .65, y - r], [x, y - r * .35], [x + r * .65, y - r], [x + r * 1.3, y - r * .1]], true, 6), { fill: P.white }); } }
}
// 9. Not again... and then the wrong nose
function again(b, t, cb) {
  if (cb >= 12.35) return blackout(b, t, cb);
  const sh = cb > 12 ? 26 : 0, f = Math.floor(t * 24), cam = { x: K(cb, [[8.6, 0], [10.6, -40]]) + (hash(f) - .5) * sh, y: K(cb, [[8.6, -330], [10.6, -290]]) + (hash(f + 2) - .5) * sh, z: K(cb, [[8.6, 1.1], [10.6, 1.4]]) }, fz = b >= 4 && b < 7;
  drawBG(sgOf('town'), set('town'), cam, fz ? 0 : .01 * beatC(b), -60); start(cam, t);
  const plug = b >= 4.4 && b < 7.6, hold = b >= 4.5 && b < 7;
  let A = b < 4 ? sneezeFace(b, 1, 3, 4) : b < 4.5 ? sneezeFace(4, 1, 3, 4) : b < 7 ? { mouth: 'pucker', mw: 120, eyes: { type: b < 5.4 ? 'wide' : 'squeeze', lx: -.8, ly: .5 }, cheek: K(b, [[4.5, 0], [6, 1], [7, 1.2]]), sq: 1 + (hash(Math.floor(t * 12)) - .5) * .03 } : b < 8 ? { mouth: 'o', eyes: { type: 'shut' }, cheek: K(b, [[7, 1.2], [7.8, 0]]) } : b < 10.3 ? { mouth: 'beam', eyes: { lx: -.8, ly: .7 }, open: .5 } : { mouth: 'o', eyes: { type: 'wide', lx: -.9, ly: .7 }, mw: 110 };
  const m = { x: 330, y: -470, R: 172, t, sq: breathe(b, b < 1 || b > 8 ? .03 : 0), fx: -.35, fy: .2, fl: b > 12 ? .3 : 1 + (hold ? .25 : 0), ...A };
  halo(m, .9);
  const scared = b >= 3 && b < 7, wAh = b >= 10;
  houses(fz ? .25 : b, { freeze: fz || b > 11.3, mouth: scared || wAh ? 'o' : 'smile', eyes: () => scared || wAh ? { type: 'wide', lx: wAh ? 0 : .4, ly: wAh ? .7 : -.4 } : { lx: Math.sin(b * Math.PI) * .6 } });
  for (const [x, i] of [[-500, 0], [560, 1]]) { shadow(x, 6, 60); pot({ x, y: 4, k: 1.05, sq: fz ? 1 : breathe(b, .05), eyes: scared || wAh ? { type: 'wide', lx: x < 0 ? .8 : -.8 } : {}, mouth: scared || wAh ? 'o' : 'grin', hands: scared ? -150 : -70 }); }
  moon(m);
  const N = moonNose(m), wx = -210, wy = 6, k = 1.12, loc = [(N[0] - wx) / k - 24, (N[1] - wy) / k + 6];
  const S = wAh ? (b < 10.6 ? { mouth: 'o', mw: 60, eyes: { lid: .5, ly: .6 }, sq: 1.06, nose: 1.5 } : b < 11.4 ? { mouth: 'yawn', mw: 60, eyes: { lid: .7, ly: .5 }, sq: 1.13, nose: 1.8 } : b < 12 ? { mouth: 'yawn', mw: 70, eyes: { type: 'shut' }, sq: 1.18, nose: 2 } : { mouth: 'open', mw: 70, open: .8, eyes: { type: 'squeeze' }, sq: .78 }) : b < 4.4 ? { mouth: b < 1 ? 'smile' : 'wavy', eyes: { type: b < 1 ? 'open' : 'wide', lx: .9, ly: -.6 } } : hold ? { mouth: 'flat', eyes: { lx: .9, ly: -.5 }, brow: 'angry' } : { mouth: 'beam', open: .5, eyes: b > 9 ? { lx: 0, ly: 0 } : { type: 'happy' } };
  shadow(wx, 6, 84);
  const r = K(b, [[4.2, 0], [4.5, 1, 'b'], [7.6, 1], [8.1, 0, 's']]);
  wick({ x: wx, y: wy, k, t, fx: wAh ? .1 : .7, fl: 1, sq: fz ? 1.03 : breathe(b, .04), lean: hold ? .1 : wAh && b < 12 ? -.08 : b >= 12 ? .2 : 0, ...S,
    armL: { x: hold ? -56 : -84, y: hold ? -70 : -110, hand: hold ? 'fist' : 'open', ang: hold ? .6 : undefined, bend: hold ? 34 : undefined },
    armR: { x: lerp(84, loc[0], r), y: lerp(-110, loc[1], r), hand: r > .5 ? 'grab' : 'open', ang: r > .5 ? -.3 : undefined, bend: lerp(-24, 46, r), k: r > .5 ? 1.35 : 1, front: true } });
  if (b < 4) { word('ah...', 620, 230, 100, b, 1, 1.4); word('AH...', 700, 260, 140, b, 3, 1); }
  if (wAh && b < 12) { word('ah...', 440, 330, 100, b, 10, .9); word('AH...', 480, 290, 140, b, 11, 1); }
  if (b >= 12) word('choo!', 900, 880, 190, b, 12, 1);
}
function blackout(b, t, cb) {
  T.BASE.splice(0, 6, 1, 0, 0, 1, 0, 0); T.frame(t); T.screenRect('#070707');
  const bl = (b0, l = .28) => b >= b0 && b < b0 + l;
  if (b < 12.95) return;
  const E = (x, y, rx, ry, d, o = {}) => { const blink = [13, 13.5, 15, 17.5, 20].some(q => bl(q + d)); for (const s of [-1, 1]) { if (blink) stroke(T.arc(x + s * rx * 1.45, y, rx * .9, ry * .25, .2, Math.PI - .2, 8), 5, { line: P.light }); else pieEye(x + s * rx * 1.45, y, rx, ry, o); } };
  const look = pick(b, [[12.9, { type: 'wide' }], [14.4, { lx: 0, ly: -.5 }], [16, { lx: 0, ly: -.9 }]]);
  const toW = pick(b, [[12.9, { type: 'wide' }], [14.2, { lx: -.9, ly: .6 }], [16, { lx: -.4, ly: -.4 }]]);
  E(1290, 570, 38, 56, 0, toW); E(725, 800, 17, 26, .15, { ...look, ...(b > 14.2 && b < 16 ? { lx: .9, ly: -.7 } : {}) });
  if (b > 13.3) { E(430, 860, 14, 21, .3, look); E(1530, 880, 14, 21, .22, look); } if (b > 13.6) for (const [x, y, d] of [[400, 600, .1], [600, 560, .35], [960, 640, .2], [1040, 850, .4]]) E(x, y, 14, 19, d, look);
  if (cb >= 14) fatTitle(T.g, 'The End', 960, 320, 190, { bounce: i => -12 * Math.max(0, Math.sin((b / 2 - i * .08) * TAU)) - 50 * Math.max(0, 1 - (cb - 14) * 3) });
  if (cb > 23) T.screenRect('#050505', clamp((cb - 23) * 1.4, 0, 1));
}
const FN = { open, street: (b, t, c) => townDance(b, t, c), sneeze, dark, climb, reach, kiss, dance: (b, t, c) => townDance(b, t, c, true), again };
export function draw(t) { const T2 = Math.floor(t * 12 + 1e-4) / 12, w = where(t), b = Math.max(0, (T2 - w.s.t) / w.s.bl); FN[w.s.id](b, T2, w.b); }
