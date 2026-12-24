"""Roofed! sounds, cut from real recordings (sources and licences: ../sounds.md). Nothing is synthesised.

  python cut_audio.py <recordings> <instruments> <songs> wav      (needs numpy and scipy)

Each line below names the recording and the second where the hit starts. Some sounds stack two or three
recordings: a spike is a ball hitting a court plus a hand smack. LEVEL keeps every sound as loud as the
one it replaced, so the mix in sound.js stays as the owner approved it.
"""
import sys, os, re, glob, pathlib, warnings, numpy as np
from math import gcd
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly, stft, istft
warnings.filterwarnings('ignore', category=wavfile.WavFileWarning); SR = 44100; RAW, INS, SONGS, OUT = map(pathlib.Path, sys.argv[1:5]); ONLY = sys.argv[5:]; os.makedirs(OUT, exist_ok=True); R = np.random.default_rng(3); PAD = .2; MEM = {}; LOG = []
def read(p, mono=True):
    if (p, mono) in MEM: return MEM[p, mono]
    sr, x = wavfile.read(p); x = (x.astype(np.float64) - 128) / 128 if x.dtype.kind == 'u' else x.astype(np.float64) / (np.iinfo(x.dtype).max if x.dtype.kind == 'i' else 1)
    if x.ndim > 1 and mono: x = x.mean(1)
    if sr != SR: g = gcd(sr, SR); x = resample_poly(x, SR // g, sr // g, axis=0)
    MEM[p, mono] = x; return x
def filt(x, lo=None, hi=None, order=2):
    for f, k in ((lo, 'high'), (hi, 'low')):
        if f: x = sosfilt(butter(order, f, k, fs=SR, output='sos'), x, axis=0)
    return x
def pitch(x, r):                                                              # r above 1 is higher and shorter
    if abs(r - 1) < 1e-4: return x
    i = np.arange(0, len(x) - 1, r); k = i.astype(int); f = i - k; return x[k] * (1 - f) + x[k + 1] * f if r < 1.02 else np.interp(i, np.arange(len(x)), filt(x, None, min(20000, SR * .47 / r)))
def fade(x, a=.001, b=.05, curve=1.6):
    x = x.copy(); n, m = max(2, int(a * SR)), max(2, int(min(b, len(x) / SR * .9) * SR)); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** curve; return x
def cut(name, at, d, r=1., lo=None, hi=None, tail=None, snap=True):
    """a hit: finds its first moment near `at`, keeps d seconds, fades the rest so the film hiss never shows"""
    x = read(RAW / f'{name}.wav'); a = int(at * SR)
    if snap: w = x[max(0, a - 900):a + 2600]; e = np.abs(filt(w, 120)); a = max(0, a - 900) + int(np.argmax(e > e.max() * .16)) - 70
    x = x[max(0, a):a + int((d * r + .02) * SR)]; x = pitch(filt(x - x.mean(), lo or 45, hi), r)[:int(d * SR)]; x = fade(x, .001, tail or d * .75); return x / (np.abs(x).max() + 1e-9)
def mix(*parts):                                                              # (sound, gain, delay)
    parts = [(p + (1, 0)[len(p) - 1:])[:3] if isinstance(p, tuple) else (p, 1, 0) for p in parts]; n = max(len(x) + int(t * SR) for x, g, t in parts); o = np.zeros(n)
    for x, g, t in parts: i = int(t * SR); o[i:i + len(x)] += x * g
    return o
def hall(rt, bright, seed, d, ch=1):                                          # room echo for the close, dry recordings
    r = np.random.default_rng(seed); t = np.arange(int(d * SR)) / SR; h = filt(r.standard_normal(len(t)) * np.exp(-6.9 * t / rt), 180, bright, 1) * np.minimum(1, t / .012); return h / np.sqrt((h ** 2).sum())
GYM = hall(.55, 3600, 1, .6); BIG = hall(.9, 2400, 2, 1.)
def room(x, wet=.2, ir=GYM, tail=.3): x = np.concatenate([x, np.zeros(int(tail * SR))]); return x + wet * fftconvolve(x, ir)[:len(x)]
def loud(x, whole=False):
    m = x if x.ndim == 1 else x.mean(1); m = filt(m, 220, 9000, 1)
    if whole: return 20 * np.log10(np.sqrt((m ** 2).mean()) + 1e-9)
    n = int(.03 * SR); c = np.cumsum(np.concatenate([[0], m ** 2])); w = min(len(m), 2 * n); return 20 * np.log10(np.sqrt((c[w:] - c[:-w]).max() / w) + 1e-9)
LEVEL = {'amb-day': -30.1, 'amb-hall': -30.9, 'amb-moon': -32.0, 'amb-night': -31.2, 'amb-rain': -29.5, 'amb-sea': -32.5, 'aww': -17.8, 'bounce': -16.7, 'cheer': -15.6, 'coin': -15.6, 'dig': -15.0, 'dive': -20.3, 'fire': -22.6, 'floor': -15.7, 'gasp': -17.9, 'join': -16.0, 'jump': -22.7, 'land': -18.8, 'lose': -18.5, 'match-point': -16.7, 'net': -22.9, 'no': -19.9, 'note': -10.2, 'pass': -16.8, 'pick': -15.0, 'roof': -14.1, 'serve': -14.5, 'set': -20.0, 'smash': -12.1, 'spike': -14.8, 'squeak': -19.7, 'star-1': -13.7, 'star-2': -13.3, 'star-3': -13.9, 'swish': -21.9, 'tap': -15.6, 'tip': -21.8, 'train': -14.4, 'unlock': -13.4, 'wall': -16.3, 'whistle-1': -17.8, 'whistle-2': -17.0, 'win-crowd': -16.7, 'win': -13.8}   # dB
def save(name, x, end=.04):
    whole = name.startswith(('amb-', 'song-')); x = np.asarray(x, float); x = x - x.mean(axis=0); x = x if whole else fade(x, .0005, end, 1); want = LEVEL.get(name, LEVEL.get(re.sub(r'-\d$', '', name), (-22 if name.endswith('fight') else -24) if name.startswith('song-') else -20)); g = 10 ** ((want - loud(x, whole)) / 20); x = x * g; top = np.abs(x).max()
    if top > .97: k = .6; a = np.abs(x); x = np.sign(x) * np.where(a < k, a, k + (.97 - k) * np.tanh((a - k) / (.97 - k)))          # rounds the highest peaks
    x = x if whole else np.concatenate([x, np.zeros(int(.12 * SR))])                          # the encoder drops the end of very short files
    wavfile.write(OUT / f'{name}.wav', SR, (np.clip(x, -1, 1) * 32767).astype(np.int16)); LOG.append((name, len(x) / SR, want, loud(x, whole), top))
def want(*names): return not ONLY or any(n.startswith(o) or o.startswith(n) for n in names for o in ONLY)

HB, RB, SM, BB, FL, FL2, RUN, TARP, SHOE = 'handball-game', 'big-red-rubber-ball', 'hand-smacks', 'basketball-bounce', 'series-of-falls-on-a-wooden-floor', 'two-falls-on-a-wooden-floor', 'running-on-a-tile-or-wooden-floor', 'tent-or-tarp-whoosh', 'shoes-squeak-on-athletic-court'
THUMP = (1.613, 9.893, 18.465, 21.198, 27.011, 4.905, 12.721, 6.588, 31.039); BOUNCE = (3.017, 5.238, 8.932, .892, 1.778, 6.220, 16.032); PALM = (17.244, 26.505, 5.454, 13.056, 1.583, 11.724, 8.225, 27.166, .814, 6.151); STEP = (12.715, 5.148, 5.513, 9.408, 6.088, .344, 1.928)

# ---- hands and ball: the court under it, the ball itself, and the hand ----------------------------------------
hb = lambda i, d=.3, **k: cut(HB, THUMP[i % 9], d, **k)
rb = lambda i, d=.2, **k: cut(RB, BOUNCE[i % 7], d, **k)
sm = lambda i, d=.09, **k: cut(SM, PALM[i % 10], d, **k)
if want('spike'):
    for i in range(5): save(f'spike-{i + 1}', mix((hb(i, .28), .8), (rb(i, .16, r=1.1), .5), (room(sm(i, hi=6500), .25), .62)))
if want('smash'):
    for i in range(3): save(f'smash-{i + 1}', mix((hb(i + 5, .34, r=.92), 1), (rb(i, .2, r=.9), .5), (room(sm(i + 5, .1, hi=8000), .4, BIG, .4), .8), (cut(BB, .0, .2, .8, snap=False), .5)))
if want('serve'):
    for i in range(3): save(f'serve-{i + 1}', mix((hb(i + 3, .3), .9), (rb(i + 3, .18), .5), (room(sm(i + 2, hi=4200), .3), .4)))
if want('set'):                                                               # fingertips: the ball's own soft pop, hardly any hand
    for i in range(5): save(f'set-{i + 1}', room(mix((rb(i + 4, .13, r=1.22, hi=2600), 1), (sm(i, .05, hi=1900, lo=300), .28, .002)), .16, tail=.15))
if want('pass'):                                                              # forearms: rounder and lower than a set
    for i in range(5): save(f'pass-{i + 1}', room(mix((rb(i + 1, .16, r=.88, hi=2200), 1), (sm(i + 4, .06, hi=1500, r=.8), .5, .001), (hb(i, .2, hi=900), .35)), .18, tail=.18))
if want('dig'):
    for i in range(3): save(f'dig-{i + 1}', mix((hb(i + 2, .28), .8), (rb(i + 6, .2, r=.8), .8), (sm(i + 1, .07, hi=2600, r=.8), .45)))
if want('tip'):
    for i in range(3): save(f'tip-{i + 1}', room(mix((rb(i + 7, .1, r=1.35, hi=2400), 1), (sm(i + 6, .04, hi=2400, lo=400), .2)), .14, tail=.12))
if want('roof'):                                                              # two pairs of hands, then the floor
    for i in range(3): save(f'roof-{i + 1}', mix((hb(i + 6, .4, r=.95), 1), (room(sm(i + 3, .1, hi=7000), .45, BIG, .5), .75), (room(sm(i + 7, .1, hi=6000), .45, BIG, .5), .55, .011), (rb(i, .2, r=.85), .6)))
if want('bounce'):
    for i in range(5): save(f'bounce-{i + 1}', room(mix((rb(i, .22, r=.92), 1), (cut(BB, 0, .16, 1.05, snap=False, hi=5000), .35)), .2))
if want('floor'):
    for i in range(3): save(f'floor-{i + 1}', mix((hb(i, .34, r=.9), 1), (room(cut(BB, 0, .2, (.86, .92, .98)[i], snap=False), .3, BIG, .3), .85), (rb(i + 2, .2, r=.85), .5)))
if want('wall'):
    for i, t in enumerate((9.174, 26.331, 15.678)): save(f'wall-{i + 1}', mix((cut(HB, t, .24), 1), (rb(i + 3, .16), .55)))
if want('net'):
    for i, t in enumerate((14.20, 12.52)): save(f'net-{i + 1}', cut(TARP, t, .3, lo=220, tail=.2))

# ---- feet and bodies ---------------------------------------------------------------------------------------------
if want('jump'):
    for i in range(3): save(f'jump-{i + 1}', cut(RUN, STEP[i], .2, lo=70, r=1.05))
if want('land'):
    for i in range(4): save(f'land-{i + 1}', mix((cut(RUN, STEP[i + 3], .24, lo=55, r=.92), 1), (cut(RUN, STEP[i], .2, lo=60, r=.96), .8, .02 + .006 * i)))
if want('dive'):
    for i, (f, t) in enumerate(((FL, 2.49), (FL, 14.80), (FL2, 1.832))): save(f'dive-{i + 1}', cut(f, t, .62, lo=70, tail=.35))
def clean(name, a, b, lo, hi):                                                # lifts a squeak out of the footsteps around it
    x = filt(read(RAW / f'{name}.wav'), lo, hi, 4); s, e = int((a - .25) * SR), int((b + .25) * SR); f, t, Z = stft(x[s:e], SR, nperseg=512, noverlap=448); m = np.abs(Z); q = (t < .2) | (t > b - a + .3); base = np.median(m[:, q], 1, keepdims=True) * 1.25; g = np.clip((m - base) / (m + 1e-12), .02, 1) ** 1.5; g = np.apply_along_axis(lambda v: np.convolve(v, np.ones(5) / 5, 'same'), 1, g); _, y = istft(Z * g, SR, nperseg=512, noverlap=448); k = int(.25 * SR); y = y[k:k + int((b - a) * SR)]; return fade(y / np.abs(y).max(), .008, .03, 1)
if want('squeak'):
    for i, (a, b, lo, hi, r) in enumerate(((3.415, 3.47, 1700, 7000, 1.), (6.485, 6.585, 1700, 6500, 1.), (3.235, 3.335, 1900, 7000, 1.), (6.30, 6.425, 1500, 6500, 1.), (5.07, 5.26, 1100, 6000, 1.15))): save(f'squeak-{i + 1}', room(pitch(clean(SHOE, a, b, lo, hi), r), .3, tail=.2))

# ---- referee: one real blast, whole, and a short one before a long one ----------------------------------------------
if want('whistle'):
    w = read(RAW / 'referee-whistle.wav'); w = w - w.mean(); one = lambda a, b, tail: fade(w[int(a * SR):int(b * SR)], .004, tail, 1.3)
    save('whistle-1', one(.12, 1.05, .5)); save('whistle-2', mix((fade(np.concatenate([w[int(.12 * SR):int(.23 * SR)], w[int(.5 * SR):int(.9 * SR)]]), .004, .38, 2), .9), (one(.12, 1.75, 1.), 1, .27)))

# ---- people --------------------------------------------------------------------------------------------------------------
def crowd(name, a, d, up=.05, down=.6, lo=140): x = read(RAW / f'{name}.wav')[int(a * SR):int((a + d) * SR)]; x = fade(filt(x, lo), up, down, 1.3); return x / (np.sqrt((x ** 2).mean()) + 1e-9)
CR = 'crowd-reactions-oohs-and-aahs'
if want('cheer'): [save(f'cheer-{i + 1}', mix((crowd(CR, a, 2.1, .03, 1.1), 1), (crowd('small-crowd-cheering', b, 1.9, .1, 1.), .45))) for i, (a, b) in enumerate(((13.6, .66), (51.28, 2.6), (60.98, 4.4)))]
if want('win-crowd'): save('win-crowd', mix((crowd(CR, 13.6, 3.6, .03, 2.), 1), (crowd('applause-and-cheering', 30.6, 5., .5, 2.6), .95), (crowd('crowd-at-a-little-league-game-indoors', 45.55, 4.2, .3, 2.2), .5)), .3)
if want('aww'): save('aww-1', crowd(CR, 45.05, 1.7, .08, .9)); save('aww-2', crowd(CR, 5.45, 1.8, .12, .9))
if want('gasp'): save('gasp', crowd('small-crowd-gasps', 37.5, 1.1, .02, .6))

# ---- places. The first and last .2 s repeat the other end, so a player can loop anywhere inside -------------------------------
def wrap(x, n, f): k = int(f * SR); a = x[:n].copy(); u = np.linspace(0, 1, k); u = u if x.ndim == 1 else u[:, None]; a[:k] = x[:k] * np.sqrt(u) + x[n:n + k] * np.sqrt(1 - u); return a
def ring(y): p = int(PAD * SR); return np.concatenate([y[-p:], y, y[:p]])
BED = 24.; WIDE = .35
def place(name, src, a, lo, hi=None, f=2., shape=None):                      # one microphone becomes two sides: the far side is another stretch of the same recording
    x = read(RAW / f'{src}.wav', False); x = x if x.ndim > 1 else np.stack([x, x], 1); x = filt(x, lo, hi); x = shape(x) if shape else x; n = int(BED * SR); k = int((BED + f + .1) * SR); near = wrap(x[int(a[0] * SR):][:k], n, f)
    if len(a) > 1 and np.abs(np.corrcoef(near[:, 0], near[:, 1])[0, 1]) > .98: far = wrap(x[int(a[1] * SR):][:k], n, f); near = np.stack([near[:, 0] + WIDE * far[:, 0], near[:, 1] - 0 + WIDE * np.roll(far[:, 1], n // 3)], 1) / (1 + WIDE * .4)
    k = 5 * near.std(); near = k * np.tanh(near / k); save(name, ring(near))                                  # softens clicks and knocks on the microphone
if want('amb'):
    place('amb-hall', 'gym-crowd-in-an-echoing-hall', (4., 44.), 130, 5000)
    place('amb-day', 'day-hot-summer-day', (1.,), 380, 9000, 2.)
    place('amb-night', 'night-crickets', (4., 58.), 240)
    place('amb-rain', 'rain-steady-rain', (6., 40.), 160, 9000)
    place('amb-sea', 'beach-surf', (3., 45.), 90, 7000, 4.)
    place('amb-moon', 'moon-quiet-night-air', (150., 190.), 70, 900, 3.)

# ---- instruments: tenor saxophone, bass guitar, cowbells, drums, claps, woodblock -----------------------------------------------
NOTE = {'C': 0, 'Cs': 1, 'D': 2, 'Ds': 3, 'E': 4, 'F': 5, 'Fs': 6, 'G': 7, 'Gs': 8, 'A': 9, 'As': 10, 'B': 11}
def bank(pat):                                                               # the sax files are named an octave below what they sound
    o = {}
    for p in glob.glob(str(INS / pat)): m = re.search(r'_([A-G]s?)(\d)_', p); o[NOTE[m[1]] + 12 * (int(m[2]) + 2)] = p
    return o
SAX = bank('sax__*_vl2_*.wav'); BASS = {(40 if k == 'E2' else 28 + (NOTE[k] - 4) % 12): p for p in glob.glob(str(INS / 'bass__*.wav')) for k in [re.search(r'bass__(\w+)\.wav', p)[1]]}
def start(p): x = read(p); x = filt(x, 30); return x[max(0, int(np.argmax(np.abs(x) > np.abs(x).max() * .08)) - 60):]
def play(b, m, d, hi=None, tail=.25, bend=0):
    k = min(b, key=lambda q: (abs(q - m), q < m)); x = start(b[k]); s = 2 ** ((m - k) / 12)
    if bend: n = int(d * SR); u = np.arange(n) / n; w = s * 2 ** ((bend * u ** 1.5 + .35 * np.sin(2 * np.pi * 5.5 * d * u) * u) / 12); i = np.cumsum(w); i = i[i < len(x) - 2]; x = np.interp(i, np.arange(len(x)), x)
    else: x = pitch(x[:int((d * s + .1) * SR)], s)[:int(d * SR)]
    x = filt(x, None, hi, 1) if hi else x; return fade(x, .0005, min(tail, d * .6), 1.2) / (np.abs(x).max() + 1e-9)
def sax(m, d=.42, **k): return play(SAX, m, d, **k)
def bass(m, d=.4): return play(BASS, m, d, 3200)
def one(name, d, r=1., lo=200, hi=None): x = pitch(filt(start(str(INS / name)), lo, hi), r)[:int(d * SR)]; return fade(x, .0005, d * .6) / (np.abs(x).max() + 1e-9)
wood = lambda i=0, r=1.: one(('woodblock__wood_click_pp_rr1.wav', 'woodblock__wood_click_mp.wav', 'woodblock__wood_click_pp_rr3.wav')[i % 3], .12, r)
cow = lambda m=77, d=.3: one('cowbell__Cowbell1_Normal_v3_rr1_Mid.wav', d, 2 ** ((m - 76.77) / 12), 250, 7500)     # this one rings an F, 23 hundredths flat
kick = lambda: one('kick__BDrumNew_hit_v7_rr1_Sum.wav', .28, 1.25, 35, 3500)
crisp = lambda x: (lambda y: y / np.abs(y).max())(.6 * x + 2.2 * filt(x, 1800))                                 # brings up the wires under the drum
snare = lambda i=0: crisp(one(f'snare__Snare3M_HitSN_v5_rr{i % 2 + 1}_Mid.wav', .24, 1.05, 120))
soft = lambda i=0: crisp(one(f'snare__Snare3M_HitSN_v3_rr{i % 2 + 1}_Mid.wav', .12, 1.05, 160))
hat = lambda i=0: one(f'hihat__HiHat_HitC_v3_rr{i % 2 + 1}_Mid.wav', .09, 1., 2500)
crash = lambda d=.9: one('hihat__HiHat_HitO_rr1_Mid.wav', d, .8, 900)
clap = lambda i=0: one(f'clap__Clap_rr{i % 6 + 1}.wav', .18, 1., 300)

# ---- little signals, all in F. sound.js moves them into the key of the song that is playing ----------------------------------------------
def stab(ms, d=.4, **k): return mix(*((sax(m, d, **k), .62, .004 * i) for i, m in enumerate(ms)))
def hits(*p, wet=.16): return room(mix(*p), wet, BIG, .3)
def roll(d, n, a=.25, b=1.): return [(soft(i), a + (b - a) * (i / n) ** 1.6, d * i / n) for i in range(n)]
if want('note'): save('note', room(mix((cow(77, .34), 1), (sax(77, .12, hi=2600), .22)), .08, tail=.1))
if want('tap'): save('tap', wood(0))
if want('no'): save('no', mix((sax(46, .16), 1), (sax(47, .16), .8, .01), (sax(45, .24), 1, .15), (sax(46, .24), .8, .16)))                      # a rude low honk
if want('coin'): save('coin', hits((cow(84, .16), .8), (cow(89, .34), 1, .065), wet=.1))
if want('train'): save('train', hits((kick(), .8), (clap(0), .5, .1), (clap(1), .5, .2), (snare(), .5, .3), (stab((65, 69, 72, 77)), 1, .3)))
if want('join'): save('join', hits((sax(65, .14), .7), (sax(68, .14), .7, .1), (sax(69, .14), .75, .2), (kick(), .7), (snare(1), .55, .3), (stab((65, 72, 77, 81), .5), 1, .3), (cow(77), .3, .45), (cow(84), .3, .55)))
if want('star'): [save(f'star-{i + 1}', hits((kick(), .8), (snare(i), .6), (stab(c), 1), (cow(q), .4, .1), *(((crash(), .3), (clap(2), .5), (clap(3), .5, .12)) if i == 2 else ()))) for i, (c, q) in enumerate((((65, 69, 72), 77), ((67, 72, 76), 79), ((69, 77, 81, 84), 84)))]
if want('pick'): save('pick', hits((cut(TARP, 8.24, .3, lo=500, snap=False), .25), *((sax(m, .1), .5, .05 * i) for i, m in enumerate((65, 67, 69, 72))), (snare(), .5, .2), (stab((69, 72, 77)), .95, .2), (cow(84), .3, .3)))
if want('unlock'): save('unlock', hits(*roll(.6, 14), *((sax(m, .1), .4, .3 + .05 * i) for i, m in enumerate((60, 62, 65, 67, 69, 72))), (kick(), .9, .62), (snare(1), .7, .62), (crash(1.1), .4, .62), (bass(41, .5), .6, .62), (stab((65, 72, 77, 81), .5), 1.1, .62), (cow(77), .35, .78), (cow(84), .35, .86), (cow(89), .4, .94)))
if want('win'):                                                               # a four-beat victory riff: stab, stab-stab, climb, big finish
    q = .125; F, B, C, TOP = (65, 69, 72), (70, 74, 77), (72, 76, 79), (69, 77, 81, 84); S = [(0, F, .22), (3, F, .14), (4, B, .22), (6, F, .14), (7, C, .14), (8, C, .22), (10, TOP, .52)]
    save('win', hits(*((stab(c, d), 1.15 if k == 10 else .85, k * q) for k, c, d in S), *((bass(m, .3), .55, k * q) for k, m in ((0, 41), (3, 41), (4, 34), (6, 41), (8, 36), (10, 41))), *((kick(), .75, k * q) for k in (0, 3, 6, 10)), *((snare(k), .6, k * q) for k in (4, 9, 10)), *((hat(k), .16, k * q) for k in range(10)), (crash(1.4), .45, 10 * q), *((cow(m), .33, (12 + i) * q) for i, m in enumerate((77, 84, 89))), wet=.2))
if want('lose'): save('lose', hits(*((sax(m, .3), .9, .3 * i) for i, m in enumerate((62, 61, 60))), (sax(59, .75, bend=-4), 1, .9), (bass(41, .3), .4), (bass(40, .3), .4, .3), (bass(39, .3), .4, .6), (bass(38, .6), .45, .9), (kick(), .5, .9), wet=.2))       # wah, wah, wah, waaah
if want('match-point'): save('match-point', hits((stab((72, 77), .12), .8), (snare(0), .6), (stab((72, 77), .12), .8, .13), (snare(1), .6, .13), (stab((69, 77, 81), .42), 1.1, .3), (kick(), .8, .3), (snare(0), .7, .3), (cow(77), .4, .3), (cow(77), .3, .4)))
if want('swish'): save('swish', cut(TARP, 8.22, .32, lo=350, snap=False, tail=.2, r=1.25))
if want('fire'): save('fire', hits((cut(TARP, 4.36, .95, lo=90, snap=False, tail=.5), .9), *roll(.42, 10, .1, .5), *((sax(m, .09), .3, .04 * i) for i, m in enumerate((53, 56, 58, 60, 63, 65, 68, 70, 72, 75))), (kick(), .8, .44), (snare(1), .6, .44), (stab((65, 71, 75, 77), .45), .95, .44), (crash(.8), .3, .44)))

# ---- songs. Finished recordings by Komiku, kept whole: only the loudness changes, and the ends wrap so they loop -------------------------------
LOOPS = {1: ('road-1', 107.52), 2: ('road-2', 68.), 3: ('road-3', 320 / 3), 4: ('road-4', 88.), 5: ('cliff-road', 88.)}
for i, (f, d) in LOOPS.items():
    for v in ('chill', 'fight'):
        if want(f'song-{i}-{v}'): x = read(SONGS / f'{f}-{v}.wav', False); n = round(d * SR); x = np.concatenate([x, np.zeros((max(0, n - len(x)), 2))]); save(f'song-{i}-{v}', ring(x[:n])); MEM.clear()
for n, d, w, l, top in LOG: print(f'{n:12s} {d:6.2f}s  loudness {w:6.1f} -> {l:6.1f}  peak before rounding {top:.2f}')
