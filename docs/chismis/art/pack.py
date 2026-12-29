"""Packs the renders for the game. python pack.py <folder of renders> <folder with ground.png, path.png and the signs> <public/games/chismis>   needs Pillow, numpy
Prints the line ART for main.js: where every picture is, and where each house's window is (for the shutters to slide over)."""
import json, os, sys
import numpy as np
from PIL import Image
SRC, GRD, OUT = sys.argv[1:4]
names = sorted(f[:-4] for f in os.listdir(SRC) if f.endswith('.png')); 
def clean(n):  # drop the grain in the faintest shadow and fade shadows out before the picture's edge, or the file triples and the edge shows
    a = np.asarray(Image.open(f'{SRC}/{n}.png').convert('RGBA')).copy(); h, w = a.shape[:2]; m = 26
    ramp = np.minimum(1, np.minimum(np.arange(w), np.arange(w)[::-1]) / m)[None, :] * np.minimum(1, np.arange(h)[::-1] / m)[:, None]; dark = a[..., :3].sum(2) < 24
    al = a[..., 3].astype(float); al = np.where(dark, al * ramp, al); a[..., 3] = al; a[al < 6] = 0
    a[..., :3] = 255 * (a[..., :3] / 255) ** (0.95 if n.endswith('-heard') else 0.84); return Image.fromarray(a)  # a little more light than the render has
pics = {n: clean(n) for n in names}
size = pics[names[0]].width; cols = 6; rows = -(-len(names) // cols)
sheet = Image.new('RGBA', (cols * size, rows * size)); at = {}
for i, n in enumerate(names): sheet.paste(pics[n], (i % cols * size, i // cols * size)); at[n] = i
win = {}
for n in names:
    if n.endswith('-shut'):
        a, b = (np.asarray(pics[n.replace('shut', k)].convert('RGB'), 'i2') for k in ('shut', 'open')); d = np.abs(a - b).sum(2) > 60; xs = np.where(d.sum(0) > 6)[0]
        win[n[:-5]] = [round(xs[0] / size, 3), round((xs[-1] + 1) / size, 3)]
sheet.save(f'{OUT}/street.webp', quality=70, alpha_quality=40, method=6)
for n, px, q in (('ground', 640, 62), ('path', 512, 58)): Image.open(f'{GRD}/{n}.png').convert('RGB').resize((px, px), Image.LANCZOS).save(f'{OUT}/{n}.webp', quality=q, method=6)
for n in ('board', 'key', 'key2'): im = Image.open(f'{GRD}/{n}.png').convert('RGBA'); im.crop(im.getchannel('A').point(lambda v: 255 * (v > 250)).getbbox()).convert('RGB').save(f'{OUT}/{n}.webp', quality=78, method=6)
print('const ART = ' + json.dumps({'size': size, 'cols': cols, 'at': at, 'win': win}, separators=(',', ':')) + ';'); print({f: os.path.getsize(f'{OUT}/{f}') // 1024 for f in os.listdir(OUT)})
