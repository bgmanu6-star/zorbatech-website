"""Foley at event times + score + 1930s optical-track ageing -> out/mix.wav"""
import os, sys, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.environ['LIB'] + '/core/audio')
import sfx as X
from sfx import SR, t_, env_exp, bp, lp, hp, norm, add
R = np.random.default_rng(1932); ev = json.load(open(HERE + '/events.json')); DUR = ev['dur']; N = int(round(DUR * SR)); FX = np.zeros((N, 2))
nz = lambda d: R.standard_normal(len(t_(d)))
def sweep(f0, f1, d): tt = t_(d); return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (tt / d)) / SR)
def whistle(e): d = e['d']; tt = t_(d); f = e['f0'] * (e['f1'] / e['f0']) ** (tt / d) * (1 + .012 * np.sin(2 * np.pi * 6 * tt)); ph = 2 * np.pi * np.cumsum(f) / SR; return norm((np.sin(ph) + .15 * np.sin(2 * ph) + bp(nz(d), 1500, 5000) * .04) * np.minimum(1, tt / .03) * np.minimum(1, (d - tt) / .05))
def wood(f, d=.1): tt = t_(d); return norm(np.sin(2 * np.pi * f * tt) * np.exp(-tt / .018) + .5 * np.sin(2 * np.pi * f * 1.52 * tt) * np.exp(-tt / .01) + hp(nz(d), 2000) * env_exp(d, .0015) * .4)
def boing(f): d = .6; tt = t_(d); ph = 2 * np.pi * np.cumsum(f * (1 + .35 * np.sin(2 * np.pi * 13 * tt) * np.exp(-tt * 4))) / SR; return norm((np.sin(ph) + .4 * np.sin(2 * ph) + .2 * np.sin(3 * ph)) * np.exp(-tt * 4.5))
def creak(d): tt = t_(d); f = 90 * 2.8 ** (tt / d); return norm(bp(2 * ((np.cumsum(f) / SR) % 1) - 1, 300, 2500) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 15 * tt))) * np.sin(np.pi * tt / d) ** .5)
def choo(big): # voiced "ah" snap into a blast of air
    d = 1.3 if big else .7; tt = t_(d); f = (190 if big else 420) * np.exp(-tt * 1.6); saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    v = (bp(saw, 350, 900) + .7 * bp(saw, 1500, 2600)) * np.exp(-tt * (5 if big else 8)); air = bp(nz(d), 900, 6500) * np.exp(-tt * (3 if big else 7)) * np.minimum(1, tt / .012)
    x = norm(v) * .8 + norm(air) * .9
    if big: x[:len(t_(.35))] += X.thump(1, 60)[:len(t_(.35))] * .9
    return norm(x)
def whoomp(big): d = 1.4 if big else .8; tt = t_(d); x = lp(nz(d), 900) * np.minimum(1, tt / .04) * np.exp(-tt * (2.6 if big else 5)); return norm(norm(x) + .8 * sweep(150, 45, d) * np.exp(-tt * 5) + .25 * hp(nz(d), 2500) * (R.random(len(tt)) > .99) * np.exp(-tt * 2))
def smack(): d = .22; tt = t_(d); return norm(sweep(700, 2300, d) * np.exp(-((tt - .09) / .035) ** 2) + 1.2 * bp(nz(d), 900, 3800) * np.exp(-np.maximum(0, tt - .11) / .008) * (tt > .11))
def deflate(): d = .5; tt = t_(d); f = 520 * np.exp(-tt * 2.2) * (1 + .06 * np.sin(2 * np.pi * 28 * tt)); return norm((bp(2 * ((np.cumsum(f) / SR) % 1) - 1, 400, 3000) + bp(nz(d), 1000, 5000) * .3) * np.sin(np.pi * tt / d) ** .6)
def squeak(): d = .16; tt = t_(d); return norm(bp(np.sign(sweep(900, 1700, d)), 800, 4000) * np.sin(np.pi * tt / d))
REC = {'blink': lambda e: (wood(2600, .06), .22, .1), 'whistle': lambda e: (whistle(e), .3, .1), 'pop': lambda e: (norm(sweep(420 * e['p'], 1300 * e['p'], .09) * env_exp(.09, .03)), .4, 0), 'tap': lambda e: (wood(900 * e['p'], .08), .3, -.05),
 'choo': lambda e: (choo(e['big']), .95 if e['big'] else .75, 0), 'puff': lambda e: (norm(bp(nz(.4), 400, 2500) * np.sin(np.pi * t_(.4) / .4) ** 2), .16, 0), 'clicklight': lambda e: (norm(wood(1500 * e['p'], .1) + np.pad(wood(700 * e['p'], .07), (0, len(t_(.1)) - len(t_(.07)))) * .8), .55, float(R.uniform(-.5, .5))),
 'tick': lambda e: (wood(1500 * e['p']), .45, 0), 'boing': lambda e: (boing(e['f']), .38, 0), 'step': lambda e: (wood(1100 + 60 * e['i'], .07), .25, 0), 'creak': lambda e: (creak(e['d']), .2, .1), 'pluck': lambda e: (norm(sweep(300, 900, .14) * env_exp(.14, .05)), .5, .1),
 'whoomp': lambda e: (whoomp(e.get('big')), .85 if e.get('big') else .6, 0), 'smack': lambda e: (smack(), .75, .1), 'squeak': lambda e: (squeak(), .4, .2), 'deflate': lambda e: (deflate(), .35, .2)}
at = {}
for e in ev['ev']:
    if e['type'] == 'sec': at[e['id']] = e; continue
    x, g, pan = REC[e['type']](e); add(FX, np.asarray(x, float), e['t'], g, pan)
# wind on the high stack: under the reach, dies as the Moon lights
def wind(s0, s1, g): d = s1 - s0; tt = t_(d); w = bp(nz(d), 250, 900); w = norm(w) * (.6 + .4 * np.sin(2 * np.pi * .35 * tt)) * np.minimum(1, tt / .5) * np.minimum(1, (d - tt) / .3); add(FX, w, s0, g, 0)
b = lambda s, q: at[s]['t'] + q * at[s]['bl']
wind(b('climb', 17), b('reach', 16), .13); wind(b('kiss', 0), b('kiss', 5.8), .05)
mus, _ = sf.read(HERE + '/out/score.wav'); mus = np.pad(mus[:N], ((0, max(0, N - len(mus))), (0, 0)))
def optical(x):
    y = np.stack([hp(lp(x[:, c], 6400, 2), 100, 2) for c in range(2)], 1); tt = np.arange(N) / SR
    i = np.clip(np.arange(N) - 40 + (.0003 * np.sin(2 * np.pi * .6 * tt) + .00007 * np.sin(2 * np.pi * 7 * tt)) * SR, 0, N - 2); k = i.astype(int); f = (i - k)[:, None]
    return np.tanh((y[k] * (1 - f) + y[k + 1] * f) * 1.35) / np.tanh(1.35)
bus = optical(mus * 1.0 + FX * .8)
bed = bp(R.standard_normal(N), 800, 6000) * .0035 + lp(R.standard_normal(N), 180) * .006
for p in (R.random(int(DUR * 9)) * (N - 200)).astype(int): L = R.integers(8, 60); bed[p:p + L] += R.standard_normal(L) * np.exp(-np.arange(L) / 10) * (.02 + R.random() * .04)
for k in range(int(DUR * 24)): s = int(k * SR / 24); c = hp(R.standard_normal(200), 1500) * np.exp(-np.arange(200) / 30); m = min(200, N - s); bed[s:s + m] += c[:m] * .012
mix = bus + bed[:, None]; mix = np.stack([X.limit(mix[:, c], .95) for c in range(2)], 1); mix *= .89 / np.abs(mix).max()
tt = np.arange(N) / SR; mix *= np.clip((DUR - tt) / .4, 0, 1)[:, None]
sf.write(HERE + '/out/mix.wav', mix.astype(np.float32), SR)
db = lambda x: round(float(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)), 1)
print({s: (db(mus[int(e['t'] * SR):int((e['t'] + e['beats'] * e['bl']) * SR)]), db(FX[int(e['t'] * SR):int((e['t'] + e['beats'] * e['bl']) * SR)])) for s, e in at.items()})
F = np.abs(np.fft.rfft(mix.mean(1))) ** 2; f = np.fft.rfftfreq(N, 1 / SR); print({k: round(float(10 * np.log10(F[(f >= k[0]) & (f < k[1])].sum() / F.sum())), 1) for k in [(20, 120), (120, 500), (500, 2000), (2000, 8000)]})
