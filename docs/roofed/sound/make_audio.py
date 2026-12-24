"""Roofed! sounds, made from scratch. Writes WAV files; encode.ps1 turns them into MP3.

What the hits are modelled on:
- a volleyball's "breathing" note is about 150 Hz (Browning, Acoustical Society of America, 1995)
- a bouncing ball is one broad low thump plus a high ring from the air inside, at 2.082 c / a,
  which is about 1080 Hz for a volleyball (Katz, "Thump, ring", 2008)
- the shell itself adds broad, quickly damped peaks around 400 to 700 Hz (Russell, basketball, 2010)
- shoe squeaks are fast slip pulses near 4800 a second; thicker rubber is lower (Djellouli et al., 2026)
So a spike is a short palm slap over that thump, a set is fingertips with almost no slap, and a pass is
forearms: flesh and thump, no crack. Everything sits in a small wooden hall with a short, warm echo.
"""
import sys, os, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
from scipy.io import wavfile

SR = 44100; OUT = sys.argv[1]; ONLY = sys.argv[2:]; os.makedirs(OUT, exist_ok=True)
R = np.random.default_rng(7); LOG = []
t_ = lambda d: np.arange(int(d * SR)) / SR
def filt(x, lo=None, hi=None, order=2):
    if lo: x = sosfilt(butter(order, lo, 'high', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(order, min(hi, SR * .49), 'low', fs=SR, output='sos'), x)
    return x
def noise(d): return R.standard_normal(int(d * SR))
def put(buf, x, at, g=1.0):
    i = int(at * SR); n = min(len(x), len(buf) - i)
    if n > 0 and i >= 0: buf[i:i + n] += x[:n] * g
def decay(t, tau, atk=.0004): return np.minimum(1, t / atk) * np.exp(-t / tau)

# ---- the hall -------------------------------------------------------------------------------
def hall(rt=.55, bright=3600, seed=1, d=.8):
    r = np.random.default_rng(seed); t = t_(d); h = r.standard_normal(len(t)) * np.exp(-6.9 * t / rt); h = filt(h, 180, bright, 1); h *= np.minimum(1, t / .012)
    for ms, g in ((9, .5), (15, .42), (23, .36), (34, .28), (47, .2)): h[int(ms / 1000 * SR)] += g * 9
    return h / np.sqrt((h ** 2).sum())
HALL = hall(); FAR = hall(.9, 2400, 2, 1.1); STREET = hall(.28, 3000, 3, .4)
def room(x, wet=.22, ir=None, tail=.5):
    x = np.concatenate([x, np.zeros(int(tail * SR))]); return x + wet * fftconvolve(x, HALL if ir is None else ir)[:len(x)]
def save(name, x, peak=.8, fade=.03):
    if ONLY and not any(name.startswith(o) for o in ONLY): return
    x = np.asarray(x, float); x = x - x.mean(axis=0); n = int(fade * SR)
    if n: f = np.linspace(1, 0, n); x[-n:] *= f if x.ndim == 1 else f[:, None]
    x = x / (np.abs(x).max() + 1e-9) * peak; wavfile.write(f'{OUT}/{name}.wav', SR, (x * 32767).astype(np.int16)); LOG.append((name, len(x) / SR))

# ---- a volleyball being touched ----------------------------------------------------------------
def ball(thump=1., slap=0., flesh=0., shell=.3, ring=.12, contact=.009, f0=150, sub=0., d=.32, bright=5200, tau=.026):
    thump *= .56; sub *= .6; shell *= 2.1; ring *= 1.5; slap *= 1.55; flesh *= 1.9                          # phone speakers start near 300 Hz, so the middle carries the hit
    t = t_(d); j = lambda s=.03: 1 + R.uniform(-s, s); f0 *= j()
    push = np.where(t < contact, np.sin(np.pi * t / contact), 0) * .9                                   # the push itself
    f = f0 * (1 + .22 * np.exp(-t / .012)); x = thump * (push + np.sin(2 * np.pi * np.cumsum(f) / SR) * decay(t, tau * j(.1), contact * .35))
    for m, g, tt in ((455, .55, .012), (610, .4, .009), (705, .3, .008)): x += shell * g * np.sin(2 * np.pi * m * j() * t + R.uniform(0, 6)) * decay(t, tt, .0012)
    for m, g, tt in ((1083, 1, .030), (1738, .35, .016)): x += ring * g * np.sin(2 * np.pi * m * j(.015) * t) * decay(t, tt, .001)
    if sub: x += sub * np.sin(2 * np.pi * np.cumsum(62 + 50 * np.exp(-t / .03)) / SR) * decay(t, .07, .003)
    if slap: x += slap * (filt(noise(d), 1100, bright) * decay(t, .0045 * j(.2), .0002) * 1.5 + filt(noise(d), 600, 1900) * decay(t, .011 * j(.2), .0004) * 1.1)
    if flesh: x += flesh * filt(noise(d), 150, 850) * decay(t, .016, .0015) * 2.2
    return np.tanh(x * 1.15)
def wood(g=1., d=.3, base=112):
    t = t_(d); return sum(g * a * np.sin(2 * np.pi * base * r * R.uniform(.96, 1.04) * t + R.uniform(0, 1)) * decay(t, tt, .0015) for r, a, tt in ((1, .5, .05), (1.68, .45, .035), (2.35, .42, .024), (3.9, .4, .015), (6.1, .28, .009)))
def mixd(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o

for i in range(1, 6): save(f'spike-{i}', room(filt(ball(1, .85, .25, .4, .16, .008, 158, .25), None, 8500), .24), .82)
for i in range(1, 4): save(f'smash-{i}', room(filt(ball(1.25, 1.15, .3, .5, .2, .0075, 150, .9, .45, 6500, .034), None, 9500), .34, FAR, .8), .95)
for i in range(1, 4): save(f'serve-{i}', room(filt(ball(1.1, .45, .4, .4, .2, .010, 146, .2), None, 6500), .3, FAR, .7), .8)
for i in range(1, 6):                                                     # ten fingertips, never quite together
    x = np.zeros(int(.3 * SR)); [put(x, ball(.55, .035, .06, .16, .1, .022, 172, 0, .25, 2600, .02), R.uniform(0, .009), .5) for _ in range(3)]; save(f'set-{i}', room(filt(x, 70, 3200), .16), .5)
for i in range(1, 6):                                                     # two forearms
    x = np.zeros(int(.32 * SR)); put(x, ball(1, .1, .75, .3, .12, .013, 138, .12, .3, 2200), 0); put(x, ball(.4, .05, .6, .2, .05, .012, 150, 0, .28, 2000), R.uniform(.002, .006), .5); save(f'pass-{i}', room(filt(x, 45, 3800), .2), .72)
for i in range(1, 4): save(f'dig-{i}', room(filt(mixd(ball(1.2, .3, 1, .35, .14, .011, 128, .6, .36, 3000, .032), wood(.25)), 40, 5200), .26), .85)
for i in range(1, 4):                                                     # four hands over the net, then the floor answers
    x = np.zeros(int(.5 * SR)); [put(x, ball(1.1, .75, .5, .5, .15, .009, 140, .7, .4, 4800, .034), a, g) for a, g in ((0, 1), (R.uniform(.004, .009), .7))]; save(f'roof-{i}', room(filt(x, 38, 8000), .36, FAR, .9), .95)
for i in range(1, 4): save(f'tip-{i}', room(filt(ball(.45, .06, .08, .25, .16, .014, 185, 0, .2, 2600, .016), 90, 3600), .16), .42)
for i in range(1, 6): save(f'bounce-{i}', room(filt(mixd(ball(.9, .06, .0, .35, .3, .012, 122, .25, .3, 2600, .03), wood(.55)), 45, 5200), .24), .7)
for i in range(1, 4): save(f'floor-{i}', room(filt(mixd(ball(1.3, .5, .1, .5, .34, .009, 112, 1., .4, 5000, .036), wood(1.1, .4, 96)), 36, 7500), .34, FAR, .8), .95)
for i in range(1, 4): save(f'wall-{i}', room(filt(ball(.9, .28, 0, .55, .34, .010, 150, .1, .3, 4200), 60, 6000), .3, STREET, .3), .7)
for i in range(1, 3):                                                     # the ball running along the net cord
    d = .28; t = t_(d); save(f'net-{i}', room(filt(noise(d), 500, 3200) * (decay(t, .05, .004) + .5 * np.exp(-((t - .07) / .02) ** 2)) + .5 * np.sin(2 * np.pi * 210 * t) * decay(t, .05), .15), .35)

# ---- feet and bodies ------------------------------------------------------------------------------
def step(g=1., d=.22, hi=1500): t = t_(d); return g * (np.sin(2 * np.pi * np.cumsum(70 + 55 * np.exp(-t / .012)) / SR) * decay(t, .03, .002) + 1.9 * filt(noise(d), 220, hi) * decay(t, .012, .001)) * .7 + wood(.6 * g, d, 105)
for i in range(1, 4): save(f'jump-{i}', room(filt(step(.9) + .25 * filt(noise(.22), 900, 3500) * decay(t_(.22), .02, .004), 45, 4200), .14), .5)
for i in range(1, 5):
    x = np.zeros(int(.34 * SR)); put(x, step(1), 0); put(x, step(.85), R.uniform(.012, .035)); save(f'land-{i}', room(filt(x, 40, 3200), .18), .6)
for i in range(1, 4):                                                     # a dive: knees, chest, then the shirt slides
    x = np.zeros(int(.75 * SR)); put(x, step(1.1, .3, 900), 0); put(x, step(.9, .3, 700), .075); d = .5; t = t_(d); put(x, filt(noise(d), 500, 2600) * np.sin(np.pi * np.minimum(1, t / d)) ** .7 * np.exp(-t / .22) * .5, .1); save(f'dive-{i}', room(filt(x, 45, 3600), .2), .6)
for i, (f, d) in enumerate(((4800, .085), (4100, .12), (3300, .15), (2900, .1), (4500, .06)), 1):
    t = t_(d); u = t / d; bend = 1 + R.uniform(-.1, .12) * u + .02 * np.sin(2 * np.pi * R.uniform(18, 40) * t); ph = 2 * np.pi * np.cumsum(f * bend * (1 + .006 * R.standard_normal(len(t)))) / SR
    x = (np.sin(ph) + .28 * np.sin(2 * ph) + .3 * np.sin(ph * .5)) * np.sin(np.pi * u) ** .6 * (1 + .35 * np.sin(2 * np.pi * 90 * t)); save(f'squeak-{i}', room(filt(x, 900, 6000, 1), .3), .32)

# ---- referee ----------------------------------------------------------------------------------------
def whistle(d, f=2950):
    t = t_(d); tr = 1 + .5 * np.sin(2 * np.pi * 36 * t + .7 * np.sin(2 * np.pi * 5 * t)); f2 = f * (1 + .012 * np.sin(2 * np.pi * 36 * t)) * (1 - .06 * np.exp(-t / .02)); ph = 2 * np.pi * np.cumsum(f2) / SR
    return (np.sin(ph) + .5 * np.sin(ph * 1.075) + .06 * R.standard_normal(len(t))) * tr * np.minimum(1, t / .012) * np.minimum(1, (d - t) / .035)
save('whistle-1', room(filt(whistle(.34), 1500, 5200), .5, FAR, .9), .34)
x = np.zeros(int(.95 * SR)); put(x, whistle(.16), 0); put(x, whistle(.6), .24); save('whistle-2', room(filt(x, 1500, 5200), .5, FAR, 1.), .34)

# ---- people: many small voices, each a buzzing throat through a mouth shape ------------------------------
VOWEL = {'a': (760, 1180, 2500), 'e': (540, 1800, 2520), 'o': (560, 880, 2400), 'u': (330, 860, 2250), 'i': (300, 2200, 2950)}
def mouth(src, v, size=1.):
    o = np.zeros(len(src))
    for f, g, bw in zip(VOWEL[v], (1, .62, .28), (90, 120, 180)): f *= size; r = np.exp(-np.pi * bw / SR); o += g * lfilter([1 - r], [1, -2 * r * np.cos(2 * np.pi * f / SR), r * r], src)
    return o
def voice(d, f, a='a', b=None, env=None, size=1., breath=.05):
    n = int(d * SR); t = np.arange(n) / SR; f = np.interp(t / d, np.linspace(0, 1, len(f)), f) * (1 + .012 * np.sin(2 * np.pi * R.uniform(4.5, 6.5) * t + R.uniform(0, 6))) * (1 + .01 * np.interp(t, np.arange(0, d + .03, .03), R.standard_normal(len(np.arange(0, d + .03, .03)))))
    ph = np.cumsum(f) / SR % 1; src = filt((1 - ph) ** 2 - .33, None, 2600, 1) + breath * R.standard_normal(n); x = mouth(src, a, size); u = np.clip((t / d - .15) / .35, 0, 1); x = x * (1 - u) + mouth(src, b, size) * u if b else x
    return x * (env(t / d) if env else np.sin(np.pi * np.clip(t / d, 0, 1)) ** .5)
def people(): k = R.random(); return (R.uniform(105, 165), 1.) if k < .42 else (R.uniform(190, 265), 1.14) if k < .82 else (R.uniform(280, 360), 1.3)
def clap(): t = t_(.05); f = R.uniform(900, 2100); return filt(noise(.05), f * .6, f * 1.7) * decay(t, R.uniform(.005, .011), .0005)
def applause(d, n, rate=(3.6, 5.6), shape=lambda u: 1):
    x = np.zeros(int((d + .1) * SR))
    for _ in range(n):
        p = 1 / R.uniform(*rate); a = R.uniform(0, .3); g = R.uniform(.3, 1)
        while a < d: put(x, clap(), a, g * shape(a / d) * R.uniform(.7, 1)); a += p * R.uniform(.88, 1.12)
    return x
def cheer(d, n, up=1.25, kinds=(('i', 'a'), ('a', None), ('u', None), ('e', 'a'), ('o', None)), spread=.28):
    x = np.zeros(int((d + spread + .1) * SR))
    for _ in range(n): f, s = people(); f *= R.uniform(1.5, 1.95); a, b = kinds[R.integers(len(kinds))]; dd = d * R.uniform(.55, 1); put(x, voice(dd, (f * .82, f * up, f * up * .97, f * .8), a, b, lambda u: np.minimum(1, u / .1) * (1 - u) ** .8, s, .09), abs(R.normal(0, spread * .45)), R.uniform(.35, 1))
    return x / np.sqrt(n)
def unit(x): return x / (np.sqrt((x ** 2).mean()) + 1e-9)
for i in range(1, 4): save(f'cheer-{i}', room(filt(mixd(unit(cheer(1.2, 26)) * .9, unit(applause(1.5, 26, shape=lambda u: (1 - u) ** .7)) * .8), 150, 4200, 1), .5, FAR, .9), .6, .3)
save('win-crowd', room(filt(mixd(unit(cheer(2.6, 44, 1.3, spread=.7)) * .9, unit(applause(4., 44, shape=lambda u: min(1, u * 5) * (1 - u) ** .55))), 150, 4200, 1), .5, FAR, 1.), .62, .6)
for i in range(1, 3): save(f'aww-{i}', room(filt(cheer(1.05, 22, .78, (('o', None), ('a', 'o'), ('a', 'u')), .16), 120, 2600, 1), .5, FAR, .8), .42, .3)
save('gasp', room(filt(cheer(.5, 20, 1.25, (('u', None), ('o', None)), .08), 200, 3000, 1), .45, FAR, .6), .4, .2)

# ---- loops. The first and last .2 s repeat the other end, so a player can loop anywhere inside ------------
PAD = .2
def loop(name, x, peak, L):
    n = int(L * SR); x = np.asarray(x); extra = x[n:]; y = x[:n].copy(); y[:len(extra)] += extra; p = int(PAD * SR); save(name, np.concatenate([y[-p:], y, y[:p]]), peak, 0)
def wrap(x, n, f=.8): k = int(f * SR); a = x[:n].copy(); u = np.linspace(0, 1, k); u = u if x.ndim == 1 else u[:, None]; a[:k] = x[:k] * np.sqrt(u) + x[n:n + k] * np.sqrt(1 - u); return a
def bed(L, lo, hi, order=1): return wrap(filt(noise(L + 1), lo, hi, order), int(L * SR))
def slow(L, parts, lo=0., hi=1.): t = t_(L); s = sum(np.sin(2 * np.pi * k * t / L + R.uniform(0, 6)) for k in parts) / len(parts); return lo + (hi - lo) * (s * .5 + .5)
def two(a, b): return np.stack([a, b], 1)
def murmur(L=16., n=26):
    N = int(L * SR); out = np.zeros((N, 2))
    for _ in range(n):
        f, s = people(); pan = R.uniform(.15, .85); a = R.uniform(0, L)
        for _ in range(int(L * .8)):
            d = R.uniform(.12, .34); x = voice(d, (f * R.uniform(.92, 1.15), f * R.uniform(.85, 1.1)), 'aeoui'[R.integers(5)], None, None, s, .1); i = int(a * SR) % N; idx = (i + np.arange(len(x))) % N; g = R.uniform(.3, 1); out[idx, 0] += x * g * (1 - pan); out[idx, 1] += x * g * pan; a += d * R.uniform(1., 1.6) + (R.uniform(.4, 1.6) if R.random() < .22 else 0)
    w = np.concatenate([out, out]); y = np.stack([fftconvolve(w[:, c], hall(.9, 1500, 20 + c, 1.))[N:2 * N] for c in (0, 1)], 1); return np.stack([filt(np.tile(y[:, c], 2), 140, 1100, 1)[N:] for c in (0, 1)], 1) / y.std()
if not ONLY or any(o.startswith('amb') for o in ONLY):
    L = 16.; N = int(L * SR); hush = lambda: bed(L, 90, 520)
    m = murmur(L); save('amb-hall', np.concatenate([(q := m * .8 + .5 * two(hush(), hush()) * 2)[-int(PAD * SR):], q, q[:int(PAD * SR)]]), .32, 0)
    # birds and a soft breeze through an open court
    def bird(f, k): d = .09; t = t_(d); x = np.zeros(int(.9 * SR)); [put(x, np.sin(2 * np.pi * np.cumsum(f * (1 + .16 * np.sin(np.pi * t / d * (1 + j % 2)))) / SR) * np.sin(np.pi * t / d) ** 1.4, j * R.uniform(.11, .15), R.uniform(.5, 1)) for j in range(k)]; return x
    a = two(bed(L, 200, 900) * slow(L, (1, 2, 3), .25, 1), bed(L, 200, 900) * slow(L, (1, 2, 5), .25, 1)) * .5
    for _ in range(9): b = room(bird(R.uniform(2300, 3900), int(R.integers(2, 6))), .5, STREET, .3); i = int(R.uniform(0, L) * SR); idx = (i + np.arange(len(b))) % N; p = R.uniform(.1, .9); g = R.uniform(.03, .11); a[idx, 0] += b * g * (1 - p); a[idx, 1] += b * g * p
    save('amb-day', np.concatenate([a[-int(PAD * SR):], a, a[:int(PAD * SR)]]), .3, 0)
    # evening: crickets in two far bushes, a sleepy city underneath
    t = t_(L); a = two(bed(L, 60, 260), bed(L, 60, 260)) * .7
    for f, r, p, g in ((4150, 1.5, .22, .05), (4480, 1.75, .8, .035), (3820, 1.25, .5, .02)): e = (np.sin(2 * np.pi * r * t) > .1) * np.clip(np.sin(2 * np.pi * 26 * t), 0, 1) ** 2; e = filt(np.tile(e, 2), None, 160, 1)[N:]; x = np.sin(2 * np.pi * f * t) * e; a[:, 0] += x * g * (1 - p) * 2; a[:, 1] += x * g * p * 2
    save('amb-night', np.concatenate([a[-int(PAD * SR):], a, a[:int(PAD * SR)]]), .24, 0)
    # rain on a tin roof: a hiss, a low drum, and separate drops
    def rain(): x = bed(L, 700, 5200) * .5 + bed(L, 120, 600) * .75; return x
    a = two(rain(), rain())
    for _ in range(900): f = R.uniform(700, 2600); d = .03; tt = t_(d); b = np.sin(2 * np.pi * f * tt) * decay(tt, R.uniform(.003, .009)); i = int(R.uniform(0, L) * SR); idx = (i + np.arange(len(b))) % N; p = R.random(); g = R.uniform(.2, 1.4); a[idx, 0] += b * g * (1 - p); a[idx, 1] += b * g * p
    save('amb-rain', np.concatenate([a[-int(PAD * SR):], a, a[:int(PAD * SR)]]), .34, 0)
    # small waves
    t = t_(L); sw = lambda ph: (.5 + .5 * np.sin(2 * np.pi * 2 * t / L + ph)) ** 2.2; a = two(bed(L, 250, 2400) * (.12 + sw(0)) + .5 * bed(L, 60, 300) * (.3 + sw(.5)), bed(L, 250, 2400) * (.12 + sw(.6)) + .5 * bed(L, 60, 300) * (.3 + sw(1.)))
    save('amb-sea', np.concatenate([a[-int(PAD * SR):], a, a[:int(PAD * SR)]]), .32, 0)
    # a slow glow for the moon
    t = t_(L); a = np.zeros((N, 2))
    for f, k in ((87.5, 1), (131.25, 2), (175, 3), (262.5, 1), (330, 2)): f = round(f * L) / L; e = slow(L, (k, k + 1), .15, 1); a[:, 0] += np.sin(2 * np.pi * f * t) * e * 60 / f; a[:, 1] += np.sin(2 * np.pi * (f + 1 / L) * t + 1) * slow(L, (k, k + 2), .15, 1) * 60 / f
    save('amb-moon', np.concatenate([(a := a + .05 * two(bed(L, 200, 1200), bed(L, 200, 1200)))[-int(PAD * SR):], a, a[:int(PAD * SR)]]), .24, 0)

# ---- instruments ------------------------------------------------------------------------------------------
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def pluck(m, d=1.6, soft=.5, body=1.):                                     # nylon string: a delay line that loses its brightness
    f = hz(m); N = SR / f - .5; n = int(N); fr = N - n; L = int(d * SR); ex = filt(R.uniform(-1, 1, n), None, 900 + 3800 * (1 - soft), 1); ex -= ex.mean(); k = max(2, int(n * .18)); ex = ex - np.roll(ex, k) * .8; y = np.zeros(L + n + 2); y[:n] = ex; g = .9965 if m < 60 else .9945
    b = np.zeros(n + 2); b[n - 1 if n > 1 else 0] = 0; h = np.zeros(n + 2); h[n] = g * .5 * (1 - fr) + 0; h[n + 1] = g * .5 * fr; h2 = np.zeros(n + 3); h2[n] += g * .5 * (1 - fr); h2[n + 1] += g * .5 * (1 - fr) + g * .5 * fr; h2[n + 2] += g * .5 * fr
    src = np.zeros(L); src[:min(n, L)] = ex[:min(n, L)]; y = lfilter([1.], np.concatenate([[1.], -h2[1:]]), src); t = np.arange(L) / SR
    y = y + body * .25 * filt(y, 90, 240, 1); return y / (np.abs(y).max() + 1e-9) * np.minimum(1, (d - t) / .08)
def kalimba(m, d=1.3):
    f = hz(m); t = t_(d); return (np.sin(2 * np.pi * f * t) * decay(t, .42, .002) + .22 * np.sin(2 * np.pi * f * 5.4 * t) * decay(t, .045, .001) + .1 * np.sin(2 * np.pi * f * 2 * t) * decay(t, .2) + .12 * filt(noise(d), 400, 2200) * decay(t, .008)) * np.minimum(1, (d - t) / .1)
def keys(m, d=2., g=1.):                                                   # soft electric piano
    f = hz(m); t = t_(d); i = 1.1 * np.exp(-t / .5) * g; return (np.sin(2 * np.pi * f * t + i * np.sin(2 * np.pi * f * t)) + .1 * np.sin(2 * np.pi * f * 14 * t) * decay(t, .05)) * decay(t, .95, .006) * (1 + .12 * np.sin(2 * np.pi * 4.6 * t)) * np.minimum(1, (d - t) / .12)
def bass(m, d=.7): f = hz(m); t = t_(d); return (np.sin(2 * np.pi * f * t) + .32 * np.sin(4 * np.pi * f * t) * np.exp(-t / .12) + .1 * filt(noise(d), 200, 900) * decay(t, .01)) * decay(t, .38, .006) * np.minimum(1, (d - t) / .06)
def shaker(g=1.): t = t_(.07); return g * filt(noise(.07), 3800, 9000) * np.sin(np.pi * t / .07) ** 2
def kick(): t = t_(.22); return np.sin(2 * np.pi * np.cumsum(48 + 70 * np.exp(-t / .02)) / SR) * decay(t, .07, .002)
def snap(): t = t_(.12); return filt(noise(.12), 900, 3200) * decay(t, .02, .001) + .5 * np.sin(2 * np.pi * 1850 * t) * decay(t, .006)
def brush(): t = t_(.16); return filt(noise(.16), 1500, 6000) * (decay(t, .035, .006))

# ---- little signals, all in the key of F so they agree with the music ----------------------------------------
save('note', room(kalimba(77, 1.1), .12, None, .2), .6)                       # retuned in the game, one step per touch
def tune(ms, gap, inst=kalimba, d=1.3, wet=.2, extra=None):
    x = np.zeros(int((gap * len(ms) + d + .1) * SR))
    for i, m in enumerate(ms):
        for q in (m if isinstance(m, tuple) else (m,)): put(x, inst(q, d), i * gap, .8)
    return room(x if extra is None else mixd(x, extra), wet, FAR, .5)
save('tap', room(.8 * kalimba(72, .16) + filt(noise(.16), 300, 1800) * decay(t_(.16), .006) * .6, .06, None, .05), .35); save('coin', tune((89, 94), .055, kalimba, .7), .4); save('train', tune((77, 81, 84), .06, kalimba, .8), .5); save('join', tune((65, 69, 72, (77, 81)), .09, pluck, 1.4), .6); save('no', room(bass(45, .2) + .3 * bass(44, .2), .06, None, .05), .4)
for i, m in enumerate((77, 81, 84), 1): save(f'star-{i}', tune((m, (m + 12, m + 7)), .06, kalimba, 1.1), .55)
save('pick', tune((72, 77, 81, (84, 89)), .055, kalimba, 1.2, .25, .35 * filt(noise(.35), 800, 5000) * np.sin(np.pi * t_(.35) / .35) ** 2), .55); save('unlock', tune((65, 72, 77, 79, 81, (84, 89)), .085, kalimba, 1.6, .3), .6)
save('win', tune(((65, 69, 72), (65, 69, 72), (70, 74, 77), (72, 76, 79), (77, 81, 84)), .15, pluck, 1.8, .3), .7); save('lose', tune(((65, 69), (64, 67), (62, 65), (57, 60, 65)), .24, pluck, 1.9, .3), .55); save('match-point', tune((72, 72, 77), .11, pluck, .9, .2), .5)
d = .9; t = t_(d); save('fire', room(filt(noise(d), 160, 1500) * np.exp(-((t - .28) / .2) ** 2) + .5 * filt(noise(d), 60, 260) * np.exp(-((t - .3) / .25) ** 2) + .25 * (R.random(len(t)) > .9992) * 6, .2) , .6)
d = .34; t = t_(d); save('swish', room(filt(noise(d), 500, 2800) * np.sin(np.pi * t / d) ** 3, .1, None, .1), .3)

# ---- music. Same chords in both, so walking onto the court feels like the band standing up -------------------------
CH = [((53, 57, 60, 64), 41), ((50, 57, 60, 65), 38), ((55, 58, 62, 65), 43), ((52, 58, 62, 67), 36), ((58, 62, 65, 69), 46), ((57, 60, 64, 67), 45), ((55, 58, 62, 65), 43), ((55, 60, 62, 65), 36)]
def song(bpm, home):
    beat = 60 / bpm; bars = 16; L = bars * 4 * beat; o = np.zeros((int((L + 3) * SR), 2)); sw = .57
    def add(x, at, g, pan=.5):
        a = at + R.uniform(-.004, .006); i = max(0, int(a * SR)); n = min(len(x), len(o) - i); o[i:i + n, 0] += x[:n] * g * np.cos(pan * np.pi / 2) * 1.3; o[i:i + n, 1] += x[:n] * g * np.sin(pan * np.pi / 2) * 1.3
    e8 = lambda b, k: (b * 4 + k // 2 + (sw if k % 2 else 0)) * beat
    TUNE = {0: ((0, 84), (3, 81), (4, 79)), 1: ((1, 77), (3, 79), (5, 81)), 2: ((0, 82), (3, 81), (5, 77)), 3: ((2, 79), (5, 76)), 4: ((0, 77), (2, 81), (5, 84)), 5: ((1, 83 - 2), (4, 79)), 6: ((0, 77), (2, 74), (3, 77), (6, 79)), 7: ((0, 79), (4, 77), (6, 72))}
    for b in range(bars):
        notes, root = CH[b % 8]
        if home:
            for k, q in enumerate((0, 2, 1, 3, 2, 1, 3, 2)): add(pluck(notes[q] + (12 if q == 0 else 0), 1.9, .62), e8(b, k), .2 * R.uniform(.75, 1), .36)
            for m in notes: add(keys(m, beat * 3.7, .8), e8(b, 0) + .01, .07, .62)
            add(bass(root, 1.1), e8(b, 0), .34); add(bass(root + 7, .6), e8(b, 5), .2)
            if b % 8 >= 2 or b >= 8: [add(shaker(R.uniform(.5, 1)), e8(b, k), .035, .7) for k in (1, 3, 5, 7)]; add(brush(), e8(b, 2), .05, .45); add(brush(), e8(b, 6), .06, .45)
        else:
            for k, g in ((0, .9), (1, .35), (3, .8), (5, .55), (6, .8), (7, .4)): [add(pluck(m + 12, .5, .45, .5), e8(b, k) + j * (.007 if k % 2 == 0 else -.006) + .03 * (k % 2), .105 * g, .3) for j, m in enumerate(notes)]
            for k, m in ((0, root), (3, root + 7), (4, root + 12), (6, root + 7)): add(bass(m, .5), e8(b, k), .34)
            [add(kick(), e8(b, k), .34) for k in (0, 4)]; [add(snap(), e8(b, k), .085, .55) for k in (2, 6)]; [add(shaker(1 if k % 2 == 0 else .6), e8(b, k), .04, .72) for k in range(8)]
        if b >= 8 or home and b in (4, 5, 6, 7): [add(kalimba(m, 1.4), e8(b, k), .15 if home else .12, .6) for k, m in TUNE[b % 8]]
    wet = np.stack([fftconvolve(o[:, c], hall(.8, 3200, 40 + c, .9))[:len(o)] for c in (0, 1)], 1); o = o + .16 * wet; o = np.stack([filt(o[:, c], 35, 7800, 1) for c in (0, 1)], 1); return np.tanh(o * 1.1), L
for name, bpm, home in (('music-home', 84, 1), ('music-match', 104, 0)):
    if not ONLY or any(name.startswith(q) for q in ONLY): x, L = song(bpm, home); loop(name, x, .62, L); print(name, 'loop seconds', round(L, 4))
print(len(LOG), 'files,', round(sum(x[1] for x in LOG), 1), 'seconds')
