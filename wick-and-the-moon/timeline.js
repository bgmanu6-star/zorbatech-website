// Single source of truth: sections, beats (frames per beat at 24 fps) and sound events
const RAW = [['open', 12, 12], ['street', 12, 12], ['sneeze', 10, 12], ['dark', 14, 12], ['climb', 20, 8], ['reach', 20, 12], ['kiss', 10, 12], ['dance', 10, 12], ['again', 24, 12]];
export const SECS = []; let f = 0;
for (const [id, beats, fpb] of RAW) { SECS.push({ id, t: f / 24, beats, bl: fpb / 24 }); f += beats * fpb; }
export const DUR = f / 24;
export const sec = id => SECS.find(s => s.id === id);
export const at = (id, b) => sec(id).t + b * sec(id).bl;
export const where = t => { let s = SECS[0]; for (const q of SECS) if (t >= q.t - 1e-6) s = q; return { s, b: (t - s.t) / s.bl }; };
export const STEPS = 18;
export const EV = SECS.map(s => ({ t: s.t, type: 'sec', id: s.id, beats: s.beats, bl: s.bl }));
const e = (id, b, type, o = {}) => EV.push({ t: at(id, b), type, ...o });
e('open', .9, 'blink'); e('open', 1.6, 'blink'); e('open', 2, 'whistle', { f0: 350, f1: 1100, d: .9 });
for (let i = 0; i < 4; i++) e('open', 4 + i * .5, 'pop', { p: 1 + i * .15 });
for (let b = 4; b < 12; b++) e('street', b, 'tap', { p: b % 2 ? 1 : 1.2 });
for (const s of ['sneeze', 'again']) { const a = s === 'sneeze' ? [2, 4] : [1, 3]; e(s, a[0], 'whistle', { f0: 300, f1: 620, d: .4 }); e(s, a[1], 'whistle', { f0: 400, f1: 1000, d: .5 }); }
e('sneeze', 7, 'choo', { big: 1 }); e('sneeze', 7.3, 'puff');
for (let i = 1; i <= 5; i++) e('dark', i * .8 + .2, 'clicklight', { p: 1.2 - i * .09 });
e('dark', 7, 'tick', { p: 1 }); e('dark', 8, 'tick', { p: 1.12 }); e('dark', 9, 'tick', { p: 1.35 }); e('dark', 11, 'boing', { f: 260 }); e('dark', 13, 'tick', { p: .8 });
for (let i = 0; i < STEPS; i++) e('climb', i + 1, 'step', { i });
e('climb', 18, 'whistle', { f0: 500, f1: 1400, d: .3 });
e('reach', 1, 'whistle', { f0: 250, f1: 950, d: 1.9 }); e('reach', 1.2, 'creak', { d: 2 }); e('reach', 5, 'creak', { d: .5 }); e('reach', 6, 'whistle', { f0: 1000, f1: 220, d: .3 }); e('reach', 6.7, 'boing', { f: 170 });
e('reach', 7.8, 'tick', { p: .9 }); e('reach', 8.5, 'tick', { p: 1.2 }); e('reach', 9.8, 'pluck'); e('reach', 10.4, 'whistle', { f0: 220, f1: 1500, d: 2.5 }); e('reach', 10.6, 'creak', { d: 2.4 }); e('reach', 16, 'whoomp', { big: 1 });
e('kiss', 4, 'tick', { p: 1.3 }); e('kiss', 6, 'smack'); e('kiss', 6.5, 'whoomp', {}); e('kiss', 8, 'tap', { p: .8 }); e('kiss', 9, 'tap', { p: .8 });
for (let b = 0; b < 10; b++) e('dance', b, 'tap', { p: b % 2 ? 1 : .8 });
e('again', 4.3, 'whistle', { f0: 500, f1: 900, d: .12 }); e('again', 4.55, 'squeak'); e('again', 7, 'deflate'); e('again', 10, 'whistle', { f0: 500, f1: 900, d: .3 }); e('again', 11, 'whistle', { f0: 600, f1: 1400, d: .4 });
e('again', 12, 'choo', { big: 0 }); e('again', 12.2, 'puff'); for (const b of [13, 13.5, 15, 17.5, 20]) e('again', b, 'blink');
EV.sort((a, b) => a.t - b.t);
