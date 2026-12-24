# Cuts the sounds of Stop at Ten out of Earth Is Full's recordings (sources and licences: ../earth-is-full/sounds.md).
# Run: python sound.py <folder with common, room, globe and solar.mp3 decoded to wav> <output wav>, then turn it into an mp3
# with ../earth-is-full/sound/convert.ps1. It prints the CUTS table for public/games/stop-at-ten/sound.js.
import sys, json, numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
SR = 32000; SRC, OUT = sys.argv[1:3]
def load(k):
    r, a = wavfile.read(f'{SRC}/{k}.wav'); a = a.astype('f8') / 32768; a = a.mean(1) if a.ndim > 1 else a
    a = a[int(np.argmax(np.abs(a[:r // 5]))) - int(.05 * r):] if k else a # each file has a click at 0.05 s
    return resample_poly(a, 320, 441)
W = {k: load(k) for k in ('common', 'room', 'globe', 'solar')}
def cut(k, at, sec, peak=.7, fade=.4):
    a = W[k][int(at * SR):int((at + sec) * SR)].copy(); n = int(len(a) * fade); a[:32] *= np.linspace(0, 1, 32); a[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; return a * peak / np.abs(a).max()
def bell(sec=1.5): # a triangle struck 15 times a second, like the hammer of an alarm clock
    hit = cut('globe', 11.69, .5, 1, .8); out = np.zeros(int(sec * SR) + len(hit))
    for i in range(int(sec * 15)): s = int(i / 15 * SR); out[s:s + len(hit)] += hit * (1 if i % 2 else .8)
    return out * .7 / np.abs(out).max()
C = dict(tick=cut('room', 1.318, .2), tock=cut('room', 2.314, .2, .55), push=cut('common', 2.9089, .3, .5), bell=bell(), slip=cut('room', 10.72, .7, .5), slap=cut('room', 12.16, .2), squeak=cut('common', 3.3789, .42, .5),
  tap=cut('common', 7.3689, .1, .6), lid=cut('common', 4.6389, .4, .5), good=cut('globe', 9.85, 1.2, .5), low=cut('common', 5.6289, .6, .8), gong=cut('common', 7.7289, 2.2, .6))
out = [np.zeros(int(.4 * SR))]; out[0][int(.05 * SR)] = .95; out[0][int(.05 * SR) + 1] = -.95; # sound.js looks for this click
at = len(out[0]); T = {}
for k, a in C.items(): T[k] = [round(at / SR, 3), round(len(a) / SR, 3)]; gap = np.zeros(int(.08 * SR)); out += [a, gap]; at += len(a) + len(gap)
wavfile.write(OUT, SR, (np.clip(np.concatenate(out), -1, 1) * 32767).astype('i2')); print(json.dumps(T))
