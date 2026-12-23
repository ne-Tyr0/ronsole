# Cuts the recordings listed in ../sounds.md into one small file per place, and writes packs.js (where each cut starts).
# Run: python build.py <folder with the original wavs> <folder with the mp3/ogg files decoded to wav> <output folder for wavs> <path to packs.js>
# Originals are named NNN_<file>, numbered in the order of ../sounds.md. Decoded ogg files are z_clock, z_vac, z_squeak, z_door.
# Then turn the wavs into 40 kbps mono mp3 (24 kHz) in public/games/earth-is-full/sfx/, on Windows with convert.ps1:
#   convert.ps1 -From <wavs> -To <sfx folder> -Match '\.wav$' -Kind mp3 -Rate 24000 -Kbps 40   (full paths)
import sys, os, json, numpy as np
from math import gcd
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfiltfilt
import warnings; warnings.filterwarnings('ignore')
RAW, DEC, OUT, PACKS = sys.argv[1:5]; SR = 24000
files = {f[:3]: os.path.join(RAW, f) for f in os.listdir(RAW) if f.endswith('.wav')} | {(f[:3] if f[0] != 'z' else f[2:-4]): os.path.join(DEC, f) for f in os.listdir(DEC) if f.endswith('.wav')}
def load(k, sr=SR):
    r, a = wavfile.read(files[k]); a = a.astype('f8') / (np.iinfo(a.dtype).max if a.dtype.kind == 'i' else 1)
    if a.ndim > 1: a = a.mean(1)
    g = gcd(r, sr); return resample_poly(a, sr // g, r // g) if r != sr else a
hp = lambda a, f: sosfiltfilt(butter(3, f, 'high', fs=SR, output='sos'), a)
def onset(a): m = np.abs(a); return max(0, int(np.argmax(m > m.max() * .06)) - int(.002 * SR))
def ends(a, i=.002, o=.12): a = a.copy(); n, m = int(i * SR), min(len(a) // 2, int(o * SR)); a[:n] *= np.linspace(0, 1, n); a[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return a
def level(a, rms, peak=.86): # loudness of the loudest 120 ms
    n = int(.12 * SR); e = np.sqrt(np.convolve(a * a, np.ones(n) / n, 'valid').max()) if len(a) > n else np.sqrt((a * a).mean()); a = a * rms / (e + 1e-9); p = np.abs(a).max(); return a * min(1, peak / p) if p > peak else a
def pitch(a, near=None):
    p = int(np.argmax(np.abs(a))); s = a[p + 1200:p + 1200 + 24576]; s = np.pad(s, (0, 24576 - len(s))) * np.hanning(24576); P = np.abs(np.fft.rfft(s, 1 << 18)); hz = np.arange(len(P)) * SR / (1 << 18); w = (hz > 30) & (hz < 5000)
    if near: t = 440 * 2 ** ((near - 69) / 12); w = (hz > t * .95) & (hz < t * 1.055)
    return 69 + 12 * np.log2(hz[np.argmax(P * w)] / 440)
def note(k, sec, near=None, rms=.17):
    a = hp(load(k), 45); m = pitch(a, near); a = a[onset(a):][:int(sec * SR)]; return level(ends(a, .001, sec * .55), rms), round(float(m), 2)
def hit(k, sec, at=None, rms=.2, cut=45, o=.4): # one knock, scrape or splash. at: where to look in a long recording
    a = hp(load(k), cut); a = a[int(at * SR):][:int((sec + .4) * SR)] if at is not None else a; a = a[onset(a):][:int(sec * SR)]; return level(ends(a, .001, sec * o), rms)
def loop(k, at, sec, rms=.06, cut=50, fade=.6): # sounds the same at both ends, so it can go round for ever
    a = load(k) if isinstance(k, str) else k; a = hp(a, cut); n, f = int(sec * SR), int(fade * SR); s = a[int(at * SR):int(at * SR) + n + f].copy(); t = np.linspace(0, np.pi / 2, f); s[:f] = s[:f] * np.sin(t) + s[n:n + f] * np.cos(t); s = s[:n]; s *= rms / np.sqrt((s * s).mean()); m = np.abs(s).max(); s = np.tanh(s / .7) * .7 if m > .7 else s; pad = int(.06 * SR); return np.concatenate([s[-pad:], s, s[:pad]])
def glass(): # four wine glasses, tuned to one chord
    out = np.zeros(SR * 9)
    for k, m in [('072', 67), ('073', 71), ('074', 74), ('075', 78)]:
        a = load(k)[SR * 2:SR * 11]; r = 2 ** ((m - pitch(a)) / 12); a = np.interp(np.arange(0, len(a) - 1, r), np.arange(len(a)), a); a = np.pad(a, (0, max(0, SR * 9 - len(a))), mode='reflect')[:SR * 9]; out += a / np.sqrt((a * a).mean())
    return out
# name: (cut). n: notes, a: background, everything else: effects
P = {
 'common': dict(steam=hit('011', .8, 40, .16, 200, .8), split=hit('146', .95, 18.1, .3), chop=hit('145', .38, 6.2, .26), chop2=hit('145', .38, 11.6, .26), clank=hit('147', .4, 12.1, .2, 120), squeak=hit('squeak', .42, 5.75, .16, 200), creak=hit('door', .7, 4.3, .12, 200), slam=hit('door', .45, 6.9, .28), cajon=hit('149', .4, None, .3), low=hit('156', .6, None, .3, 30), cymbal=hit('157', 1., None, .24), tap=hit('154', .1, None, .2), tap2=hit('155', .12, None, .2), gong=hit('025', 2.2, None, .22), tick=hit('clock', .09, 2.93, .18, 900)),
 'earth': dict(a=loop('000', 104, 6.6, .055), n=[note('007', 1.5, 55), note('005', 1.3, 65), note('008', .9, 79), note('001', .7, 83)], drop=hit('009', .25), near=hit('010', .35, None, .2)),
 'jupiter': dict(a=loop('011', 30, 6, .05), n=[note('013', 1.5), note('019', .6, 61), note('023', .5, 77), note('021', .5, 84)], drop=hit('018', .45), drop2=hit('017', .4), near=hit('024', .3), thunder=hit('012', 2, 147.2, .3, 30)),
 'solar': dict(a=loop('026', 43, 6, .05, 90), n=[note('028', 1.7, 60), note('029', 1.4, 72), note('031', 1.2, 86)], drop=hit('036', .5, None, .13), near=hit('040', .7, None, .13), boom=hit('037', .8), hum=hit('038', .9, 1.5, .12)),
 'nursery': dict(a=loop('041', 83, 6.4, .055), n=[note('045', 1.7, 60), note('047', 1.5, 74), note('049', 1.2, 88)], drop=hit('054', .3, None, .12), near=hit('053', .8, None, .12, 300), plop=hit('041', .3, 82.8, .2)),
 'galaxy': dict(a=loop('055', 57, 7, .06, 120), n=[note('062', 1.6, 52), note('060', 1.5, 62), note('057', 1.3, 70), note('059', .7, 84)], drop=hit('066', .7, None, .12, 300), near=hit('067', .9, None, .12, 300), lake=hit('055', 1.2, 51, .24, 80)),
 'universe': dict(a=loop(glass(), 0, 6.6, .05), n=[note('076', 1.5, 72), note('077', 1.2, 84), note('079', 1., 88)], drop=hit('084', .9, None, .1, 400), near=hit('082', .8, None, .14)),
 'everything': dict(a=loop('085', 12, 5.4, .035, 300), n=[note('087', 1.1, 49), note('095', 1.1, 67), note('088', .9, 73)], drop=hit('097', .45, None, .2), near=hit('099', .7, None, .13), wolf=hit('086', 2.2, 1.6, .2, 250), didge=hit('098', 1.1, 3, .2)),
 'room': dict(a=loop('clock', .72, 6.03, .05, 450, .3), n=[note('108', 1.6, 55), note('105', 1.3, 73), note('111', .8, 91)], drop=hit('117', .4, None, .14), near=hit('116', .8, None, .14, 200), toot=hit('115', .5, None, .16, 200), slap=hit('118', .2, None, .26), vac=hit('vac', .7, 1, .16, 90), pedal=hit('112', .4, None, .14)),
 'globe': dict(a=loop('119', 14, 6.6, .055), n=[note('123', 1.5), note('127', 1.3), note('124', 1.2)], drop=hit('130', .5, None, .12, 300), near=hit('132', .9, None, .1, 500), bells=hit('131', 1.5, None, .15, 300), rub=hit('129', .3, None, .12)),
 'phone': dict(a=loop('133', 5, 7, .05), n=[note('139', 1.6, 44), note('135', 1.4, 60), note('140', 1.2, 68), note('138', .9, 76)], drop=hit('143', .12), near=hit('152', .35, None, .16), whistle=hit('141', .5, None, .14, 300), loon=hit('144', 1.9, 38, .16, 300)),
}
table = {}
for name, pack in P.items():
    gap = np.zeros(int(.07 * SR)); out = [np.zeros(int(.12 * SR))]; out[0][int(.05 * SR)] = .9; out[0][int(.05 * SR) + 1] = -.9; t = {}; at = len(out[0]) # the click at 0.05 s tells the game how much silence the mp3 added
    def add(a): 
        global at; s = at; out.append(a); out.append(gap); at += len(a) + len(gap); return [round((s / SR), 4), round(len(a) / SR, 4)]
    for k, v in pack.items():
        if k == 'n': t[k] = [[*add(a), m] for a, m in v]
        elif k == 'a': s, l = add(v); t[k] = [round(s + .06, 4), round(l - .12, 4)]
        else: t[k] = add(v)
    w = np.concatenate(out); wavfile.write(f'{OUT}/{name}.wav', SR, (np.clip(w, -1, 1) * 32767).astype('i2')); table[name] = t; print(name.ljust(10), round(len(w) / SR, 1), 's', '| notes', [m for *_, m in t.get('n', [])])
open(PACKS, 'w', encoding='utf-8', newline='\n').write('// Made by docs/earth-is-full/sound/build.py. For each cut: where it starts, how long it is, and for notes (n) its real pitch. a: the background, which loops.\nexport const PACKS = ' + json.dumps(table).replace('], "', '],\n  "').replace('}, "', '},\n"') + ';\n')
