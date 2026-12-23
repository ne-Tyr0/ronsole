"""Draws the hand-inked outline and the shadow of a cartridge, in the same wobbly line as the wordmark.

    python tools/ink.py <slug> [<slug> ...]

Traces the silhouette of src/games/<slug>/cart.svg and puts two paths at its start, replacing earlier ones.
Needs Chrome or Edge, and: pip install opencv-python numpy
"""
import pathlib, random, re, subprocess, sys, tempfile
import cv2
import numpy as np

BROWSERS = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome']
SCALE, PAD = 4, 20  # pixels per unit, and room around the art


def silhouette(svg):
    browser = next(b for b in BROWSERS if pathlib.Path(b).exists())
    w, h = 240 + 2 * PAD, 300 + 2 * PAD
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        page, shot = pathlib.Path(tmp, 'page.html'), pathlib.Path(tmp, 'shot.png')
        page.write_text(f'<style>*{{margin:0}}svg{{display:block;margin:{PAD}px;width:240px;height:300px;overflow:visible}}'
                        f'.a-lit,.c-on{{opacity:0}}</style>{svg}', encoding='utf-8')
        subprocess.run([browser, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000',
                        f'--force-device-scale-factor={SCALE}', f'--window-size={w},{h}', f'--user-data-dir={tmp}/profile',
                        f'--screenshot={shot}', page.as_uri()], check=True, capture_output=True, timeout=60)
        return cv2.imread(str(shot), cv2.IMREAD_UNCHANGED)[:, :, 3]


def outline(alpha, seed):
    random.seed(seed)
    mask = (alpha > 150).astype(np.uint8) * 255  # leaves out glows
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9 * SCALE, 9 * SCALE)))
    mask = cv2.threshold(cv2.GaussianBlur(mask, (0, 0), 1.1 * SCALE), 110, 255, cv2.THRESH_BINARY)[1]
    path = ''
    for contour in cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
        if cv2.contourArea(contour) < 60 * SCALE * SCALE:
            continue
        corners = cv2.approxPolyDP(contour, 1.1 * SCALE, True)[:, 0] / SCALE - PAD
        points = []
        for a, b in zip(corners, np.roll(corners, -1, axis=0)):
            for t in np.arange(0, 1, 1 / max(1, round(np.hypot(*(b - a)) / 34))):  # long edges get a few bends
                points.append(a + (b - a) * t + [random.uniform(-.9, .9), random.uniform(-.9, .9)])
        n = len(points)
        path += f'M{points[0][0]:.1f} {points[0][1]:.1f}'
        for i in range(n):  # a loose curve through the points
            p0, p1, p2, p3 = (points[(i + k) % n] for k in (-1, 0, 1, 2))
            pull = min(.14, 3 / max(1, np.hypot(*(p2 - p1))))
            c1, c2 = p1 + (p2 - p0) * pull, p2 - (p3 - p1) * pull
            path += 'C' + ' '.join(f'{v:.1f}' for v in (*c1, *c2, *p2))
        path += 'z'
    return path


for slug in sys.argv[1:]:
    file = pathlib.Path('src/games', slug, 'cart.svg')
    svg = re.sub(r'<path class="(?:shade|ink)"[^>]*/>', '', file.read_text(encoding='utf-8'))
    d = outline(silhouette(svg), slug)
    head = svg.index('>') + 1
    file.write_text(f'{svg[:head]}<path class="shade" d="{d}"/><path class="ink" d="{d}"/>{svg[head:]}', encoding='utf-8', newline='\n')
    print(slug, len(d), 'characters')
