"""Draws the cartridge: a house at night, one neighbour whispering to another in the lit window, shell-pane shutters that slam on hover, a jeepney sign.

    python docs/chismis/cart.py && python tools/ink.py chismis
"""
import pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

ROOT = pathlib.Path(__file__).parents[2]
font = TTFont(ROOT / 'public/games/chismis/barya.woff2')


def name(text, middle, base, width):
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    x, spots = 0, []
    for ch in text:
        spots.append((cmap[ord(ch)], x)); x += glyphs[cmap[ord(ch)]].width
    box = BoundsPen(glyphs)
    for g, at in spots:
        glyphs[g].draw(TransformPen(box, (1, 0, 0, 1, at, 0)))
    k = width / (box.bounds[2] - box.bounds[0]); left = middle - k * (box.bounds[0] + box.bounds[2]) / 2
    pen = SVGPathPen(glyphs, lambda v: f'{v:.1f}'.rstrip('0').rstrip('.'))
    for g, at in spots:
        glyphs[g].draw(TransformPen(pen, (k, 0, 0, -k, left + at * k, base)))
    return pen.getCommands()


def row(shape, spots):
    return ''.join(shape.format(x=x, y=y) for x, y in spots)


SHELL = ['#e9e2cf', '#d5d6cc', '#f1ead6', '#c9d0c9', '#dfdccb']  # capiz: every pane a slightly different milk
closed = ''.join(f'<path d="M{x} {y}h15v20h-15z" fill="{SHELL[(i * 3 + j * 2) % 5]}"/><path d="M{x} {y + 20}l15-20v20z" fill="#8fa3a0" opacity=".28"/>'
                 for i, x in enumerate((48, 66, 84, 102, 123, 141, 159, 177)) for j, y in enumerate((122, 145, 168, 191)))
folded = ''.join(f'<path d="M{x} {y}h9v19h-9z" fill="{SHELL[(i * 2 + j) % 5]}"/>' for i, x in enumerate((25.5, 205.5)) for j, y in enumerate((123, 146, 169, 192)))
bulbs = [(24, 38), (24, 57), (24, 76), (216, 38), (216, 57), (216, 76), (45, 25.5), (70, 20), (95, 17), (120, 16), (145, 17), (170, 20), (195, 25.5)]
title = name('Chismis', 120, 0, 162)

roof = ''.join(f'<path d="M{120 + d * .86:.1f} 70L{120 + d:.1f} 108" stroke="{c}" stroke-width="4"/>' for d in range(-104, 105, 13) for c in ['#7d2a20'])

# the one who knows: curlers, a hand to her mouth, eyes on the street
teller = '''<path d="M44 214c0-22 12-30 34-30s36 9 36 30z" fill="#d8322a"/><path d="M44 214c0-22 12-30 24-30-9 8-12 18-12 30z" fill="#a51f22"/>
<g fill="#ffd34d"><circle cx="70" cy="203" r="3"/><circle cx="86" cy="197" r="3"/><circle cx="98" cy="207" r="3"/><circle cx="60" cy="193" r="2.4"/></g>
<path d="M72 178h16v11q-8 7-16 0z" fill="#9c5d38"/>
<path d="M57 162c-3-34 50-36 50-2 0 5-2 9-4 11l-42 2c-3-3-4-6-4-11z" fill="#2a1a1f"/>
<path d="M62 160c0-14 9-20 21-20 13 0 21 8 21 19 0 4 4 6 4 9 0 2-3 2-4 4-1 9-9 16-19 16-14 0-23-12-23-28z" fill="#cf8f60"/>
<path d="M62 160c0-8 3-14 8-17-3 14 1 32 15 45-14 0-23-12-23-28z" fill="#a96a42"/>
<path d="M60 160c0-15 10-22 23-22 12 0 20 6 21 17-10-9-29-9-36 2-1 4-3 7-5 8-2-1-3-3-3-5z" fill="#2a1a1f"/>
<circle cx="64" cy="167" r="5" fill="#cf8f60"/><circle cx="64" cy="174" r="2.6" fill="#ffd34d"/>
<g fill="#7fd0da"><rect x="49" y="146" width="17" height="12" rx="6" transform="rotate(-52 57 152)"/><rect x="59" y="132" width="18" height="13" rx="6.5" transform="rotate(-24 68 138)"/><rect x="77" y="127" width="18" height="13" rx="6.5" transform="rotate(4 86 133)"/><rect x="94" y="135" width="17" height="12" rx="6" transform="rotate(38 102 141)"/></g>
<g stroke="#2f7f8c" stroke-width="2.2" stroke-linecap="round"><path d="M54 154l7 5M57 149l7 5M63 135l4 9M69 132l4 9M83 129l-1 9M90 129.5l-1 9M100 135l-6 7M105 139l-6 7"/></g>
<path d="M80 157q5-4 9-1M95 155q4-3 7 0" fill="none" stroke="#2a1a1f" stroke-width="2.6" stroke-linecap="round"/>
<path d="M79 164q5-4 11 0-1 5-6 5-4 0-5-5zM95 163q4-3 8 0 0 5-4 5-3 0-4-5z" fill="#fff"/><path d="M85 162.5h5q0 6-3 6-2 0-2-6zM99 162h4q0 5-2 5.5-2 0-2-5.5z" fill="#2a1a1f"/><path d="M78 164q6-5 13 0M94 163q5-4 9 0" fill="none" stroke="#2a1a1f" stroke-width="2" stroke-linecap="round"/>
<path d="M88 176q7 4 13-2-1 8-7 8-5 0-6-6z" fill="#7c1230"/>
<path d="M98 214c4-9 5-18 4-26-1-6 0-14 4-19 2-3 5-2 5 1l-1 7c3-4 7-4 8 0 1 9-2 17-4 23l-2 14z" fill="#cf8f60"/><path d="M98 214c4-9 5-18 4-26 5 8 5 17 3 26z" fill="#a96a42"/><path d="M110 178l-2 8M115 180l-2 8" stroke="#a96a42" stroke-width="1.8" stroke-linecap="round"/>'''

# the one who didn't, until now: grey bun, glasses, one hand on her cheek
hearer = '''<path d="M124 214c0-20 12-29 34-29s36 8 36 29z" fill="#6a49b0"/><path d="M194 214c0-20-10-28-22-29 7 9 9 18 8 29z" fill="#4a3182"/>
<path d="M144 186q14 12 28 0" fill="none" stroke="#fff3d6" stroke-width="4" stroke-dasharray=".1 5" stroke-linecap="round"/>
<circle cx="161" cy="133" r="11" fill="#b9b4bb"/><path d="M161 122a11 11 0 0 1 9 17q-6 1-9-1 6-6 0-16z" fill="#8f8893"/>
<path d="M150 178h16v11q-8 7-16 0z" fill="#8c5535"/>
<path d="M132 163c-3-33 54-33 51 0-1 5-3 8-5 10h-41c-3-2-5-5-5-10z" fill="#b9b4bb"/><path d="M183 163c1-13-7-21-17-24 6 9 9 20 8 34h4c2-2 4-5 5-10z" fill="#8f8893"/>
<path d="M136 163c0-13 9-19 21-19s22 7 22 19c0 15-9 26-21 26s-22-11-22-26z" fill="#e0a678"/><path d="M179 163c0-7-3-12-8-15 3 14 0 31-13 41 12 0 21-11 21-26z" fill="#bb7d52"/>
<path d="M134 163c0-14 10-21 23-21s24 7 24 21c-5-3-8-7-9-11-9 3-21 3-29-1-1 5-4 10-9 12z" fill="#b9b4bb"/>
<path d="M141 152q5-5 10-2M163 150q5-3 10 2" fill="none" stroke="#6d6672" stroke-width="2.6" stroke-linecap="round"/>
<g fill="#fff" stroke="#c4251d" stroke-width="2.6"><circle cx="147" cy="164" r="7.5"/><circle cx="167" cy="164" r="7.5"/></g><path d="M154.5 163q2.5-2 5 0" fill="none" stroke="#c4251d" stroke-width="2.6"/><circle cx="144" cy="164" r="3" fill="#2a1a1f"/><circle cx="164" cy="164" r="3" fill="#2a1a1f"/>
<ellipse cx="156" cy="180" rx="5" ry="6" fill="#7c1230"/><path d="M152.5 183q3.5-3 7 0-1 3-3.5 3t-3.5-3z" fill="#e8697a"/>
<path d="M192 214c-2-8-5-14-7-18-3-6-4-12-8-16-3-3-6-1-5 3l2 6c-3-2-6 0-5 4 2 8 6 14 8 21z" fill="#e0a678"/><path d="M192 214c-2-8-5-14-7-18-1 6-1 12 0 18z" fill="#bb7d52"/>'''

art = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300">
<path d="M58 256h124v40H58z" fill="#2c1c12"/><path d="M68 268h14v28H68zM90 268h14v28H90zM113 268h14v28h-14zM136 268h14v28h-14zM158 268h14v28h-14z" fill="#ffbe4a"/>
<path d="M22 100h196v162H22z" fill="#23736f"/><path d="M22 100h196v24H22z" fill="#123f45"/><path d="M22 222h196v40H22z" fill="#2f8c86"/><path d="M44 222h152l14 40H30z" fill="#55a996"/>
<path d="M22 100h11v162H22z" fill="#1a5a5a"/><path d="M207 100h11v162h-11z" fill="#154b4e"/>
<path d="M56 236h128v20H56z" fill="#1c3a3c"/><path d="{''.join(f'M{x} 236q5 5 0 10t0 10h7q-5-5 0-10t0-10z' for x in range(62, 178, 14))}" fill="#e8b45a"/><path d="M52 233h136v5H52zM52 254h136v5H52z" fill="#6b4528"/>
<path d="M40 116h160v100H40z" fill="#ffbe4a"/><path d="M40 116h160v13H40z" fill="#d98a27"/><path d="M106 129h28l16 87H90z" fill="#ffd57c"/><path d="M118.5 116h3v9h-3z" fill="#4a2f1c"/><circle cx="120" cy="130" r="6.5" fill="#fff6d8"/>
<g class="a-sway" style="transform-box:fill-box;transform-origin:50% 100%">{teller}</g>{hearer}
<g class="c-on"><path d="M40 116h160v100H40z" fill="#6b4528"/>{closed}<path d="M120 116v100" stroke="#2c1c12" stroke-width="3"/></g>
<g class="c-off"><path d="M22 116h16v100H22zM202 116h16v100h-16z" fill="#6b4528"/>{folded}</g>
<path d="M40 116h160v100H40z" fill="none" stroke="#4a2f1c" stroke-width="6"/>
<path d="M16 212h208v13H16z" fill="#8a5a34"/><path d="M16 220h208v5H16z" fill="#4a2f1c"/>
<path d="M28 68h184l22 42H6z" fill="#b5452f"/>{roof}<path d="M160 86l24 0 5 14-27 0zM47 76l22 0-6 13-22 0z" fill="#cf7347"/><path d="M6 106h228v9H6z" fill="#54180f"/>
<path d="M12 32Q120-8 228 32V88H12z" fill="#c4251d"/><path d="M12 80h216v8H12z" fill="#8a1519"/><path d="M33 40Q120 12 207 40V80H33z" fill="#f4c81f"/><path d="M33 68h174v12H33z" fill="#e2a915"/>
<path d="{title}" fill="#fff3c4" stroke="#fff3c4" stroke-width="5" stroke-linejoin="round" transform="translate(0 73) scale(1 1.42)"/><path d="{title}" fill="#7c1219" transform="translate(1.4 75) scale(1 1.42)"/><path d="{title}" fill="#d3261e" transform="translate(0 73) scale(1 1.42)"/>
<g fill="#ffe9a8">{row('<circle cx="{x}" cy="{y}" r="3.6"/>', bulbs)}</g><g class="a-lit" fill="#fff">{row('<circle cx="{x}" cy="{y}" r="4.8"/>', bulbs)}</g>
</svg>'''
(ROOT / 'src/games/chismis/cart.svg').write_text(art.replace('\n', ''), encoding='utf-8')
print(len(art))
