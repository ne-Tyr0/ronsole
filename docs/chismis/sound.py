"""Cuts sfx.wav from the recordings in sounds.md. python sound.py <folder of wavs named by Freesound number> <out folder>
Then make the mp3 with docs/earth-is-full/sound/convert.ps1 (-Kind mp3) and paste the printed CUTS into sound.js."""
import json, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt
SRC, OUT, R = sys.argv[1], sys.argv[2], 44100

def read(n, a, b):  # seconds a to b, one channel, no rumble
    r, x = wavfile.read(f'{SRC}/{n}.wav', mmap=True)
    x = x[int(a * r):int(b * r)].astype('f8').mean(axis=1) / 32768; assert r == R
    return sosfiltfilt(butter(2, 90, 'high', fs=R, output='sos'), x)
def level(x, db):  # by the loudest tenth of a second, never clipping
    n = R // 10; e = max(np.sqrt(np.mean(x[i:i + n] ** 2)) for i in range(0, max(1, len(x) - n), n // 2))
    x = x * 10 ** (db / 20) / e; return x * min(1, .9 / np.abs(x).max())
def fade(x, a=.01, b=.08):
    x = x.copy(); i, o = int(a * R), int(b * R); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o) ** 2; return x
def loop(x, s=1.2):  # the end melts into the start, so it repeats without a seam
    n = int(s * R); t = np.linspace(0, np.pi / 2, n); y = x[:-n].copy(); y[:n] = x[:n] * np.sin(t) + x[-n:] * np.cos(t); return y

w = read(996, 0, 13.2); tail = int(11.2 * R); slam = tail + int(np.argmax(np.abs(w[tail:])))
CLIPS = {
    'shut': fade(level(w[slam - int(.42 * R):slam + int(.42 * R)], -13), .05, .2),
    'open': fade(level(read(996, 3.55, 4.35), -20), .03, .2),
    'psst1': fade(level(read(143902, 1.5, 2.15), -19), .04, .15),
    'psst2': fade(level(read(143902, 5.1, 5.75), -19), .04, .15),
    'psst3': fade(level(read(193810, 4.55, 5.2), -19), .04, .15),
    'psst4': fade(level(read(193810, 10.6, 11.25), -19), .04, .15),
    'gecko': fade(level(read(587213, 1.95, 5.05), -17), .02, .3),
    'rooster': fade(level(read(838086, 3.65, 5.15), -17), .02, .2),
    'crowd': fade(level(read(480724, 16.9, 19.7), -15), .15, 1.4),
    'talk': loop(level(read(480756, 11.0, 19.2), -20)),
    'night': loop(level(read(840375, 100, 113.2), -26)),
}
out, cuts, at = [np.zeros(int(.4 * R))], {}, .4
out[0][int(.05 * R)] = .9; out[0][int(.05 * R) + 1] = -.9  # the click that sound.js looks for
for k, x in CLIPS.items():
    cuts[k] = [round(at, 4), round(len(x) / R, 4)]; pad = np.zeros(int(round(.12 * R)))
    if k in ('talk', 'night'): out += [x, x[:int(.12 * R)]]
    else: out += [x, pad]
    at += len(x) / R + len(pad) / R
wavfile.write(f'{OUT}/sfx.wav', R, (np.concatenate(out) * 32767).astype('i2')); print('const CUTS = ' + json.dumps(cuts) + ';'); print(round(at, 1), 's')
