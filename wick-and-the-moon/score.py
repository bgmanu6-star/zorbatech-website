"""Original 1930s dance-band score, written on the film's beat grid (events.json) -> out/score.wav"""
import os, sys, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ['LIB']; sys.path.insert(0, LIB); os.chdir(LIB)
from core.audio import sampler as S
from core.audio.sfx import SR
ev = json.load(open(HERE + '/events.json')); DUR = ev['dur']; SEC = {e['id']: e for e in ev['ev'] if e['type'] == 'sec'}
S.seed(1932); E = []
def T(s, b): return SEC[s]['t'] + b * SEC[s]['bl']
def n(s, b, inst, p, d, v=.7, pan=0., g=1.): E.append((T(s, b), inst, p, max(.05, d * SEC[s]['bl'] * .95), v, pan, g))
M = S.midi
A = [(0,'A4',.66),(.66,'C5',.34),(1,'D5',.66),(1.66,'C5',.34),(2,'A4',1),(3,'F#4',.66),(3.66,'A4',.34),(4,'B4',.66),(4.66,'D5',.34),(5,'F5',.66),(5.66,'E5',.34),(6,'D5',.66),(6.66,'Bb4',.34),(7,'G4',.9)]
B = [(0,'C5',.66),(.66,'F5',.34),(1,'E5',.66),(1.66,'F5',.34),(2,'D5',.66),(2.66,'F5',.34),(3,'Ab4',.9),(4,'A4',.66),(4.66,'C5',.34),(5,'Bb4',.66),(5.66,'G4',.34),(6,'F4',1.5)]
CH = {'F':('F2','C2',['A3','C4','F4']),'D7':('D2','A1',['F#3','C4','D4']),'G7':('G2','D2',['F3','B3','D4']),'C7':('C2','G2',['E3','Bb3','C4']),'Bb':('Bb1','F2',['F3','Bb3','D4']),'Bbm':('Bb1','F2',['F3','Bb3','Db4']),
      'Gm':('G2','D2',['G3','Bb3','D4']),'A7':('A1','E2',['G3','C#4','E4']),'Dm':('D2','A1',['F3','A3','D4']),'Fm':('F2','C2',['F3','Ab3','C4'])}
CA = ['F','D7','G7','C7']; CB = ['F','Bb','F','F']
def tune(s, b0, mel, inst, v=.7, tr=0, pan=.1, k=1, g=1, upto=99):
    for b, p, d in mel:
        if b < upto: n(s, b0 + b * k, inst, M(p) + tr, d * k, v * (1.05 if b % 2 == 0 else .95), pan, g)
def rhythm(s, b0, chords, v=.6, tr=0, drums=1, per=2, tuba=1, ban=1):
    for i, c in enumerate(chords):
        lo, hi, up = CH[c]
        for q in range(per):
            b = b0 + i * per + q
            if q % 2 == 0:
                if tuba: n(s, b, 'tuba_stac', M(lo if q % 4 == 0 else hi) + tr, .7, v, -.15, .85)
                n(s, b, 'upright', M(lo) + tr, .5, v * .8, -.2, .7)
                if drums: E.append((T(s, b), 'bass_drum', None, .4, v * .55, 0, .5))
            else:
                for p in up:
                    n(s, b, 'upright', M(p) + tr, .4, v * .85, -.2, .75)
                    if ban: n(s, b, 'strumstick', M(p) + tr + 12, .3, v * .8, .35, .5)
                if drums: E.append((T(s, b), 'snare2', 'taps', .2, v * .5, .1, .5))
            if drums:
                E.append((T(s, b), 'hihat', 'closed', .15, v * .55, .25, .4)); E.append((T(s, b + .66), 'hihat', 'closed', .1, v * .35, .25, .4))
def stab(s, b, ps, d=.4, v=.8, tr=0):
    for p, i, pan in zip(ps, ['trombone_stac' if d < .6 else 'trombone', 'trumpet_stac' if d < .6 else 'trumpet', 'trumpet_stac' if d < .6 else 'trumpet', 'clarinet'], [-.3, .15, .3, .1]): n(s, b, i, M(p) + tr, d, v, pan, .8)
def crash(s, b, v=.7): E.append((T(s, b), 'crash', None, 2.2, v, .1, .55))
def roll(s, b0, b1, v0=.2, v1=.7):
    k = 0; b = b0; st = 1 / 8 / (SEC[s]['bl'] / .5)
    while b < b1: E.append((T(s, b), 'snare2', 'on', .12, v0 + (v1 - v0) * (b - b0) / (b1 - b0), .05 * (-1) ** k, .4)); b += st; k += 1
# 1 title: a held breath, then the tune on muted trumpet
for p in ['F3','A3','C4','E4']: n('open', .2, 'vibraphone', p, 2.4, .4, .1, .8)
for i, p in enumerate(['C4','E4','G4','Bb4','C5','E5','G5']): n('open', 2 + i * .25, 'clarinet', p, .26, .5 + .04 * i, .15, .8)
stab('open', 3.75, ['E3','Bb3','G4','C5'], .3, .7); crash('open', 4, .5)
rhythm('open', 4, CA, .6); tune('open', 4, A, 'trumpet_mute', .78, g=1.1)
# 2 street: the full band
rhythm('street', 0, CB + ['F', 'C7'], .68); tune('street', 0, B, 'clarinet', .75, 12, .2, g=.9); tune('street', 0, B, 'trumpet', .72, 0, .05)
for b, p in [(0,'F3'),(2,'Bb3'),(4,'C4'),(6,'A3')]: n('street', b, 'trombone', p, 1.7, .55, -.35, .7)
tune('street', 8, A, 'xylophone', .7, 12, -.2, upto=4); stab('street', 7.33, ['F3','C4','A4','F5'], .3, .8); stab('street', 11.66, ['E3','Bb3','G4','C5'], .3, .7)
# 3 sneeze: thin vamp, rising worry, stop, blast
rhythm('sneeze', 0, ['F'], .5, drums=0)
for b in range(2, 6): n('sneeze', b, 'tuba_stac', M('C2') + (b - 2) , .5, .5, -.1, .8)
for b, ps in [(2.5, ['E3','Bb3','Db4']), (4.5, ['F#3','C4','Eb4'])]:
    for p in ps: n('sneeze', b, 'clarinet', p, 1.3, .5, .1, .7)
roll('sneeze', 4.4, 6, .1, .6)
crash('sneeze', 7, .95); stab('sneeze', 7, ['Bb2','E4','G4','Db5'], .5, .95); n('sneeze', 7, 'tuba', 'F1', 1, .9)
for i, p in enumerate(['Bb3','A3','Ab3','G3']): n('sneeze', 8 + i * .33, 'trombone', p, .4, .5, -.2, .8)
n('sneeze', 9.33, 'trombone', 'F#3', .5, .45, -.2, .8)
# 4 dark: nothing, then tiptoe
for b, p in [(7,'C2'),(8,'Db2'),(9,'D2'),(10,'Eb2')]: n('dark', b, 'tuba_stac', p, .5, .42, -.1, .9)
n('dark', 7.66, 'bassoon_stac', 'G3', .3, .5, .2); n('dark', 8.66, 'bassoon_stac', 'Ab3', .3, .5, .2); n('dark', 9.66, 'bassoon_stac', 'B3', .3, .5, .2)
for i, p in enumerate(['G4','C5','E5']): n('dark', 13 + i * .33, 'trumpet_stac', p, .3, .6 + i * .1, .1)
# 5 climb: fast oom-pah; the chimneys themselves are the xylophone
CL = ['Fm','C7','Fm','Gm','Bb','G7','C7','C7','C7','F']
crash('climb', 0, .45); rhythm('climb', 0, CL, .62, 0)
for i, p in enumerate([ 'F4','G4','Ab4','C5','C5','Bb4','Ab4','G4','F4','Ab4','G4','Bb4','D5','D5','F5','D5','E5','G5']): n('climb', i + .5, 'clarinet_stac', p, .4, .6, .2, .8)
for b, p in [(0,'F3'),(2,'E3'),(4,'F3'),(6,'G3'),(8,'Bb3'),(10,'B3'),(12,'C4'),(14,'E4')]: n('climb', b, 'trombone', p, 1.6, .55 + b * .015, -.3, .75)
SC = ['F4','G4','Ab4','Bb4','C5','D5','Eb5','F5','G5','A5','Bb5','B5','C6','D6','E6','F6','G6','C7']
for i, p in enumerate(SC): n('climb', i + 1, 'xylophone', M(p) + (12 if i < 4 else 0), .8, .85, -.1, 1.15); n('climb', i + 1, 'marimba', M(p) - (0 if i < 8 else 12), .6, .6, -.1, .7)
stab('climb', 18, ['F3','C4','A4','F5'], .35, .85); crash('climb', 18, .5)
# 6 reach: strain up / fall short / hush / the gift / light
roll('reach', 1, 5.9, .08, .55)
for i, p in enumerate(['C3','D3','E3','F#3','G#3']): n('reach', 1 + i, 'trombone', p, 1, .4 + .08 * i, -.25, .8); n('reach', 1 + i, 'clarinet', M(p) + 16, 1, .35 + .08 * i, .2, .7)
for b, p in [(7.5,'E4'),(8.2,'C4')]: n('reach', b, 'clarinet', p, .7, .38, .1, .8)
for b, p, d in [(9.8,'A4',.6),(10.5,'C5',.5),(11,'D5',.8),(12,'C5',.6),(12.66,'D5',.34),(13,'F5',.9),(14,'E5',.6),(14.66,'F5',.34),(15,'G5',.9)]: n('reach', b, 'clarinet', p, d, .5 + (b - 10) * .06, .12); 
for b, ps in [(10.5,['F3','A3','C4']),(12,['Bb3','D4','F4']),(13,['B3','D4','G4']),(14,['C4','E4','G4']),(15,['C4','E4','Bb4'])]:
    for p in ps: n('reach', b, 'horn', p, 1, .35 + (b - 10) * .07, -.2, .7)
roll('reach', 12.5, 15.9, .05, .65)
crash('reach', 16, .95); n('reach', 16, 'tuba', 'F1', 3, .8); E.append((T('reach', 16), 'bass_drum', None, 1, .9, 0, .8))
for p, i in [('F3','trombone'),('C4','horn'),('A4','trumpet'),('F5','trumpet'),('A5','clarinet')]: n('reach', 16, i, p, 2.6, .85, 0, .8)
for i, p in enumerate(['C6','F6','A6','C7','A6','F6','C6','A5']): n('reach', 17 + i * .25, 'glockenspiel', p, 1, .5, .3, .6)
for p, i in [('E3','trombone'),('Bb3','horn'),('G4','trumpet_mute')]: n('reach', 19, i, p, .9, .5, 0, .7)
# 7 kiss: clarinet alone over soft piano
for b, c in [(0,'Fm'),(2,'Bbm'),(4,'C7')]:
    lo, _, up = CH[c]; n('kiss', b, 'upright', lo, 1.8, .4, -.2)
    for i, p in enumerate(up): n('kiss', b + .5 + i * .33, 'upright', p, 1.2, .38, -.15)
for b, p, d in [(.5,'C5',.9),(1.5,'Ab4',.5),(2,'Bb4',1.1),(3.2,'Ab4',.4),(3.66,'F4',.5),(4.2,'G4',.6),(4.9,'E4',.8)]: n('kiss', b, 'clarinet', p, d, .55, .12)
crash('kiss', 6.5, .6)
for i, p in enumerate(['C4','E4','G4','C5','E5','G5','C6']): n('kiss', 6.5 + i * .14, 'clarinet', p, .16, .7, .15, .9)
rhythm('kiss', 7.5 - .5, ['Bb'], .5, 2, drums=0); stab('kiss', 9, ['E3','Bb3','G4','C5'], .3, .75, 2); stab('kiss', 9.66, ['E3','Bb3','G4','C5'], .25, .8, 2); roll('kiss', 8.5, 10, .1, .6)
# 8 dance: everybody, up a tone
crash('dance', 0, .8); rhythm('dance', 0, CA + ['F'], .82, 2); tune('dance', 0, A, 'trumpet', .88, 2); tune('dance', 0, A, 'clarinet', .75, 14, .25, g=.85); tune('dance', 0, A, 'xylophone', .6, 14, -.25, g=.7)
for b, p in [(0,'F3'),(1,'A3'),(2,'F#3'),(3,'A3'),(4,'G3'),(5,'B3'),(6,'Bb3'),(7,'E3')]: n('dance', b, 'trombone', M(p) + 2, .8, .72, -.35, .8)
stab('dance', 8, ['F3','C4','A4','F5'], .3, .9, 2); stab('dance', 8.66, ['E3','Bb3','G4','C5'], .25, .85, 2); stab('dance', 9, ['F3','C4','A4','F5'], .8, .98, 2); crash('dance', 9, .8)
# 9 again
rhythm('again', 0, ['F'], .5, 2, drums=0); n('again', 2, 'tuba_stac', 'D2', .5, .5); n('again', 3, 'tuba_stac', 'Eb2', .5, .55)
for b, ps in [(1.4, ['E3','Bb3','Db4']), (3.3, ['F#3','C4','Eb4'])]:
    for p in ps: n('again', b, 'clarinet', p, .7 if b > 3 else 1.2, .5, .1, .7)
rhythm('again', 8, ['F'], .6, 2); tune('again', 4, B, 'trumpet_mute', .75, 2) if False else None
for b, p, d in [(8,'B4',.66),(8.66,'D5',.34),(9,'C5',.66),(9.66,'A4',.3)]: n('again', b, 'trumpet_mute', p, d, .75, .1)
for b, p in [(10.4,'C#4'),(11.4,'D#4')]: n('again', b, 'bassoon', p, .55, .55, .1)
stab('again', 12, ['Bb2','E4','G4','Db5'], .4, .8)
for b, p, d in [(14,'D5',.66),(14.66,'E5',.34),(15,'D5',.66),(15.66,'B4',.34),(16,'G4',1.4)]: n('again', b, 'trumpet_mute', p, d, .6, .1)
for b, p in [(14,'G2'),(15,'D2'),(16,'G2')]: n('again', b, 'tuba_stac', p, .6, .5, -.1)
for b, p in [(18,'B3'),(18.66,'D4'),(19,'F4')]: n('again', b, 'upright', p, .7, .5, -.1)
for p in ['E4','C4','Bb3']: n('again', 20, 'upright', p, 1.2, .45, -.1)
n('again', 20, 'clarinet', 'G4', .6, .45, .1); n('again', 20.66, 'clarinet', 'A4', .3, .45, .1); n('again', 21, 'clarinet', 'F#4', .8, .45, .1)
stab('again', 22, ['G3','D4','B4','G5'], .3, .8); n('again', 22, 'tuba_stac', 'G1', .6, .8)

mix = S.render(E, dur=DUR, master=False).astype(np.float64)
mix = S.room(mix, size=.22, mix=.13)
tt = np.arange(len(mix)) / SR
# band stops: hard silence, reverb tails included
for s, b0, b1 in [('sneeze', 6, 7), ('dark', 0, 6.9), ('reach', 6, 7.4), ('kiss', 5.9, 6.5), ('again', 4, 7.9), ('again', 12.8, 13.95)]:
    a, z = T(s, b0), T(s, b1); mix *= np.clip(np.maximum((a - tt) / .02, (tt - z) / .004), 0, 1)[:, None]
sf.write(HERE + '/out/score.wav', (mix / np.quantile(np.abs(mix), .9999) * .84).clip(-1, 1).astype(np.float32), SR)
used = sorted({e[1] for e in E}); open(HERE + '/out/instruments.txt', 'w').write('\n'.join(S.credits(used))); print(len(E), 'notes', used)
