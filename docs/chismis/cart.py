"""Draws the cartridge: a house at night, the neighbour in the lit window, shell-pane shutters that close on hover, a jeepney sign.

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


skin = '#c98a5b'
panes = ''.join(f'<path d="M{x} {y}h15v21h-15z" fill="{c}"/>' for x, y, c in [(63, 113, '#dfe9ea'), (83, 113, '#c3d3d8'), (103, 113, '#d6e2e4'), (123, 113, '#c3d3d8'), (143, 113, '#e6eeee'), (162, 113, '#cbdade'),
    (63, 139, '#c3d3d8'), (83, 139, '#e2ebec'), (103, 139, '#c9d8dc'), (123, 139, '#dfe9ea'), (143, 139, '#c3d3d8'), (162, 139, '#d9e4e6'), (63, 165, '#d6e2e4'), (83, 165, '#c3d3d8'), (103, 165, '#e2ebec'), (123, 165, '#cbdade'),
    (143, 165, '#d6e2e4'), (162, 165, '#c3d3d8'), (63, 191, '#c9d8dc'), (83, 191, '#dfe9ea'), (103, 191, '#c3d3d8'), (123, 191, '#e2ebec'), (143, 191, '#cbdade'), (162, 191, '#dfe9ea')])
art = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300">
<path d="M58 258h124v38H58z" fill="#2c1c12"/><path d="M68 268h14v28H68zM90 268h14v28H90zM113 268h14v28h-14zM136 268h14v28h-14zM158 268h14v28h-14z" fill="#ffbe4a"/>
<path d="M28 74h184v188H28z" fill="#2f8c86"/><path d="M194 74h18v188h-18z" fill="#1f655f"/><path d="M28 74h184v30H28z" fill="#1a5550"/><path d="M28 238h166M28 250h166" stroke="#256f69" stroke-width="3"/>
<path d="M42 8h156l36 74H6z" fill="#a33a2c"/><path d="M55.0 8L25.0 82M68.0 8L44.0 82M81.0 8L63.0 82M94.0 8L82.0 82M107.0 8L101.0 82M120.0 8L120.0 82M133.0 8L139.0 82M146.0 8L158.0 82M159.0 8L177.0 82M172.0 8L196.0 82M185.0 8L215.0 82" stroke="#74241b" stroke-width="4"/><path d="M98 30l34 0 4 18-42 0zM170 52l28 0 6 14-32 0z" fill="#c4683f"/><path d="M6 78h228v12H6z" fill="#5a1a13"/>
<path d="M60 109h120v107H60z" fill="#ffbe4a"/><path d="M60 109h120v14H60zM60 109h12v107H60z" fill="#e0942c"/>
<g transform="translate(-10 -19.4) scale(2.6)"><g class="a-sway" style="transform-box:fill-box;transform-origin:50% 100%"><path d="M31 90.5c0-12 8-12.5 19-12.5s19 .5 19 12.5z" fill="#d8322a"/><path d="M45 76h10v6q-5 4-10 0z" fill="#a9683f"/><ellipse cx="50" cy="69" rx="13" ry="12.5" fill="{skin}"/>
<path d="M35 66c-3-20 33-20 30 0-7-5-23-5-30 0z" fill="#2a1a1f"/><g fill="#8fd0d8" stroke="#2b5f6b" stroke-width="1.2"><rect x="33" y="54" width="10" height="7" rx="3.5"/><rect x="45" y="51.5" width="10" height="7" rx="3.5"/><rect x="57" y="54" width="10" height="7" rx="3.5"/></g>
<path d="M41 70q3-4 6 0M53 70q3-4 6 0" fill="none" stroke="#2a1a1f" stroke-width="1.6" stroke-linecap="round"/><path d="M42.5 73.5h15q-1 7-7.5 7t-7.5-7z" fill="#5c0f2a"/><path d="M44 73.5h12v2H44z" fill="#fff"/></g></g>
<g class="c-on"><path d="M60 109h120v107H60z" fill="#6b4528"/>{panes}<path d="M120 109v107" stroke="#2c1c12" stroke-width="5"/></g>
<path d="M60 109h120v107H60z" fill="none" stroke="#4a2f1c" stroke-width="9"/><path d="M46 212h148v17H46z" fill="#4a2f1c"/>
<path d="M22 28h196v62H22z" fill="#f4c81f" stroke="#c4251d" stroke-width="7"/><path d="M27 48h186M27 69h186" stroke="#d9ab12" stroke-width="2"/><path d="{name('Chismis', 120, 73, 174)}" fill="#c4251d"/><path d="M27 33h5v5h-5zM208 33h5v5h-5zM27 80h5v5h-5zM208 80h5v5h-5z" fill="#7d6a45"/>
</svg>'''
(ROOT / 'src/games/chismis/cart.svg').write_text(art.replace('\n', ''), encoding='utf-8')
print(len(art))
