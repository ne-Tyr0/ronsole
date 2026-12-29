"""Builds the night barangay in Blender and renders it to small pictures.
   python barangay.py <texture folder> <output folder> [size] [samples] [names,comma]      needs: pip install bpy
Textures are Poly Haven's 1k jpgs (CC0), named <name>_diff.jpg, _nor_gl.jpg, _rough.jpg. Names are listed in TEX."""
import bpy, math, os, sys, random
from mathutils import Vector
TEXDIR, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
SIZE, SAMPLES = int(sys.argv[3] if len(sys.argv) > 3 else 320), int(sys.argv[4] if len(sys.argv) > 4 else 64)
ONLY = sys.argv[5].split(',') if len(sys.argv) > 5 else None
os.makedirs(OUT, exist_ok=True)
FONT = os.environ.get('SIGN_FONT')  # Barya Lang Po Sa Umaga (OFL), for the shop sign
SPAN = 2.7          # how much of the world a picture shows
TILT = math.radians(57)

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SAMPLES; S.cycles.use_denoising = True
S.cycles.max_bounces = 5; S.render.film_transparent = True; S.render.resolution_x = S.render.resolution_y = SIZE
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = 1.0
S.render.use_persistent_data = True

MATS = {}
def mat(name, tex=None, tint=(1, 1, 1), scale=1.0, rough=0.8, metal=0.0, bump=1.0, glow=None, power=0, clear=0.0, mix=1.0, turn=0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Base Color'].default_value = (*tint, 1)
    if clear: b.inputs['Transmission Weight'].default_value = clear
    if glow: b.inputs['Emission Color'].default_value = (*glow, 1); b.inputs['Emission Strength'].default_value = power
    if tex:
        co, mp = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3; mp.inputs['Rotation'].default_value = (0, 0, turn)
        l.new(co.outputs['Object'], mp.inputs['Vector'])
        def img(kind, data):
            t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{TEXDIR}/{tex}_{kind}.jpg', check_existing=True); t.projection = 'BOX'; t.projection_blend = 0.15
            if data: t.image.colorspace_settings.name = 'Non-Color'
            l.new(mp.outputs['Vector'], t.inputs['Vector']); return t
        mul = n.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1
        hsv = n.new('ShaderNodeHueSaturation'); hsv.inputs['Saturation'].default_value = mix; hsv.inputs['Value'].default_value = 1.5 if mix < 1 else 1
        l.new(img('diff', False).outputs['Color'], hsv.inputs['Color']); l.new(hsv.outputs['Color'], mul.inputs[6]); mul.inputs[7].default_value = (*tint, 1); l.new(mul.outputs[2], b.inputs['Base Color'])
        l.new(img('rough', True).outputs['Color'], b.inputs['Roughness'])
        nm = n.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = bump; l.new(img('nor_gl', True).outputs['Color'], nm.inputs['Color']); l.new(nm.outputs['Normal'], b.inputs['Normal'])
    MATS[name] = m; return m

ROOT = None
def own(o, m=None, smooth=False):
    o.parent = ROOT
    if m: o.data.materials.append(m)
    if smooth: o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    return o
def box(x, y, z, w, d, h, m, rot=(0, 0, 0), bevel=0.008):  # x, y centre, z bottom
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=rot); o = bpy.context.object
    o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel: v = o.modifiers.new('b', 'BEVEL'); v.width = min(bevel, w / 3, d / 3, h / 3); v.segments = 2
    return own(o, m)
def ball(x, y, z, r, m, s=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=r, location=(x, y, z), rotation=rot); o = bpy.context.object; o.scale = s; return own(o, m, True)
def rod(a, b, r, m, r2=None):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=r, radius2=r if r2 is None else r2, depth=d.length, location=(a + b) / 2, rotation=d.to_track_quat('Z', 'Y').to_euler()); return own(bpy.context.object, m, True)
def mesh(verts, faces, m, smooth=True):
    d = bpy.data.meshes.new('m'); d.from_pydata(verts, [], faces); d.update(); o = bpy.data.objects.new('m', d); S.collection.objects.link(o); return own(o, m, smooth)
def sheet(x, y, z, w, l, slope, m, turn=0, waves=9, amp=0.03):  # corrugated tin; x, y, z = middle of the top edge, runs down towards -y
    nx, ny, v, f = waves * 10, 3, [], []
    for j in range(ny + 1):
        for i in range(nx + 1): v.append((-w / 2 + w * i / nx, -l * j / ny, amp * math.sin(i / nx * waves * 2 * math.pi)))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; f.append((a, a + 1, a + nx + 2, a + nx + 1))
    o = mesh(v, f, m); o.location = (x, y, z); o.rotation_euler = (slope, 0, turn); t = o.modifiers.new('t', 'SOLIDIFY'); t.thickness = 0.012; return o

wood = lambda: mat('wood', 'weathered_planks', (1.3, 1.05, .8), 1.4)
dark = lambda: mat('dark', None, (.012, .012, .016), rough=1)
SKIN = [(.36, .17, .085), (.28, .125, .06), (.42, .21, .11)]
def person(x, y, z, k, s=1.0):  # somebody leaning on the sill with a hand up to the mouth
    r = random.Random(k); skin = mat(f'skin{k % 3}', tint=SKIN[k % 3], rough=.55)
    cloth = mat(f'cloth{k % 6}', tint=[(.75, .08, .1), (.05, .35, .5), (.8, .4, .03), (.5, .06, .35), (.12, .42, .16), (.75, .7, .6)][k % 6], rough=.9)
    hair = mat('hair' if k % 4 else 'grey', tint=(.012, .009, .009) if k % 4 else (.35, .34, .33), rough=.45)
    ball(x, y, z + .02 * s, .135 * s, cloth, (1.15, .75, 1.2)); rod((x, y - .01, z + .14 * s), (x, y - .03 * s, z + .24 * s), .04 * s, skin)
    ball(x, y - .045 * s, z + .315 * s, .1 * s, skin, (.92, .95, 1.08)); ball(x, y - .015 * s, z + .345 * s, .11 * s, hair, (1, .98, 1))
    if k % 3 == 0: ball(x, y + .03 * s, z + .47 * s, .05 * s, hair)            # bun
    elif k % 3 == 1: ball(x, y + .04 * s, z + .22 * s, .11 * s, hair, (1.05, .6, 1.4))  # long hair
    for e in (-1, 1): ball(x + e * .035 * s, y - .138 * s, z + .325 * s, .012 * s, dark())
    side = 1 if k % 2 else -1
    rod((x + side * .13 * s, y - .02, z + .1 * s), (x + side * .17 * s, y - .13 * s, z + .1 * s), .034 * s, skin); rod((x + side * .17 * s, y - .13 * s, z + .1 * s), (x + side * .075 * s, y - .15 * s, z + .27 * s), .03 * s, skin)
    ball(x + side * .07 * s, y - .155 * s, z + .29 * s, .036 * s, skin, (.6, 1, 1.25))
    rod((x - side * .13 * s, y - .02, z + .08 * s), (x - side * .16 * s, y - .16 * s, z + .01), .034 * s, skin); rod((x - side * .16 * s, y - .16 * s, z + .015), (x - side * .02 * s, y - .19 * s, z + .015), .03 * s, skin)

def lamp(x, y, z, power, col=(1, .5, .16), r=.08):
    d = bpy.data.lights.new('l', 'POINT'); d.energy = power; d.color = col; d.shadow_soft_size = r; o = bpy.data.objects.new('l', d); o.location = (x, y, z); S.collection.objects.link(o); o.parent = ROOT; return o
def capiz(x, y, z, w, h, state, glow=0):  # one sliding panel: a wooden grid with shell panes
    pane = lambda v: mat(f'shell{v}', tint=((.5, .53, .5), (.4, .44, .43), (.58, .57, .5))[v], rough=.3, glow=(1, .55, .2) if glow else None, power=glow)
    frame = mat('frame', 'weathered_planks', (2.6, 2.1, 1.6), 2)
    t = .02
    for i in range(3):
        for j in range(4): box(x - w / 2 + w * (i + .5) / 3, y, z + h * j / 4, w / 3, .012, h / 4, pane((i * 5 + j * 7 + int(x * 40)) % 5 % 3), bevel=0)
    for i in range(4): box(x - w / 2 + w * i / 3, y - .01, z, t if i in (0, 3) else .011, .022, h, frame, bevel=0)
    for j in range(5): box(x, y - .01, z + h * j / 4 - t / 2, w, .022, t if j in (0, 4) else .011, frame, bevel=0)

def shell(w, d, z0, h, wall, wx, wz, ww, wh):  # four walls with a real hole in the front one, and a room behind it
    f, t = -d / 2, .05
    box(0, d / 2 - t / 2, z0, w, t, h, wall); box(-w / 2 + t / 2, 0, z0, t, d, h, wall); box(w / 2 - t / 2, 0, z0, t, d, h, wall)
    l, r = wx - ww / 2, wx + ww / 2
    box((-w / 2 + l) / 2, f + t / 2, z0, l + w / 2, t, h, wall); box((w / 2 + r) / 2, f + t / 2, z0, w / 2 - r, t, h, wall)
    box(wx, f + t / 2, z0, ww, t, wz - z0, wall); box(wx, f + t / 2, wz + wh, ww, t, z0 + h - wz - wh, wall)
    box(0, 0, z0 + h - .01, w - .02, d - .02, .01, dark(), bevel=0); box(0, 0, z0, w - .02, d - .02, .01, dark(), bevel=0)
    box(0, d / 2 - .09, z0 + .02, w - .12, .01, h - .05, mat('room', 'painted_plaster_wall', (.95, .62, .36), 1), bevel=0)

def window(wx, f, wz, ww, wh, state, k):
    wd = wood()
    box(wx, f - .035, wz - .05, ww + .2, .12, .05, wd); box(wx, f - .02, wz + wh, ww + .16, .08, .045, wd)
    for e in (-1, 1): box(wx + e * (ww / 2 + .025), f - .015, wz, .05, .07, wh, wd)
    if state == 'shut':
        for e in (-1, 1): capiz(wx + e * ww / 4, f - .015 - .012 * (e > 0), wz, ww / 2 + .01, wh, state)
    else:
        for e in (-1, 1): capiz(wx + e * (ww * .5 + ww * .17), f - .05, wz, ww * .36, wh, state)  # slid aside
        if state == 'heard':
            lamp(wx - ww * .3, f + .3, wz + wh * .8, 15, r=.12); lamp(wx + ww * .3, f + .3, wz + wh * .5, 9, r=.12); lamp(wx, f - .75, wz + .1, 5, (1, .55, .24), .2); person(wx, f + .03, wz + .01, k, wh / .46)
        else: lamp(wx + ww * .2, f + .36, wz + wh * .62, 2.2, (1, .56, .24))

def plant(x, y, k=1.0, seed=1):
    r = random.Random(seed); g = mat('leaf', tint=(.06, .2, .045), rough=.5); box(x, y, 0, .16 * k, .16 * k, .13 * k, mat('pot', tint=(.35, .1, .05)))
    for i in range(11):
        a, o = r.random() * 6.28, .1 + r.random() * .12; ball(x + math.cos(a) * o * k * .7, y + math.sin(a) * o * k * .7, (.17 + r.random() * .16) * k, .07 * k, g, (.55, 1.3, .3), (r.random(), r.random(), a))
def gable(w, d, z, rise, over, m, front=False):  # ridge runs left to right, or towards us
    a, b = (d, w) if not front else (w, d); half = a / 2 + over; sl = math.atan2(rise, a / 2); ln = half / math.cos(sl)
    for e in (0, 1):
        turn = (math.pi * e) + (math.pi / 2 if front else 0); sheet(0, 0, z + rise + .02, b + over * 2, ln, sl, m, turn, waves=max(7, int((b + over * 2) * 5.5)))
    rod((0, -b / 2 - over, z + rise + .035) if front else (-b / 2 - over, 0, z + rise + .035), (0, b / 2 + over, z + rise + .035) if front else (b / 2 + over, 0, z + rise + .035), .035, m)
def ends(w, d, z, rise, wall, front=False):
    if front: v = [(-w / 2, -d / 2 + .02, z), (w / 2, -d / 2 + .02, z), (0, -d / 2 + .02, z + rise), (-w / 2, d / 2 - .02, z), (w / 2, d / 2 - .02, z), (0, d / 2 - .02, z + rise)]
    else: v = [(-w / 2 + .02, -d / 2, z), (-w / 2 + .02, d / 2, z), (-w / 2 + .02, 0, z + rise), (w / 2 - .02, -d / 2, z), (w / 2 - .02, d / 2, z), (w / 2 - .02, 0, z + rise)]
    mesh(v, [(0, 1, 2), (3, 4, 5)], wall, False)
def steps(x, f, z, m, n=3, w=.34):
    for i in range(n): box(x, f - .07 - .09 * i, 0, w, .1, z * (n - i) / (n + .4), m)
def door(x, f, z0, h, m, w=.27):
    box(x, f - .012, z0, w + .07, .03, h + .04, wood()); box(x, f - .025, z0, w, .03, h, m)
    for j in range(5): box(x, f - .045, z0 + h * (.5 + j * .085), w - .08, .014, .022, m, (.5, 0, 0), 0)

TIN = lambda: mat('tin', 'worn_corrugated_iron', (1.25, 1.25, 1.25), .9, metal=.35, bump=.15, turn=math.pi / 2)
RUST = lambda: mat('rust', 'rusty_corrugated_iron', (1.5, 1.2, 1.1), .9, metal=.2, bump=.15, turn=math.pi / 2)
RED = lambda: mat('red', 'worn_corrugated_iron', (1.5, .36, .26), .9, metal=.1, bump=.15, turn=math.pi / 2)
GREEN = lambda: mat('green', 'worn_corrugated_iron', (.4, 1.05, .68), .9, metal=.1, bump=.15, turn=math.pi / 2)
NIPA = lambda: mat('nipa', 'thatch_roof_angled', (2.1, 1.65, 1.1), .8)
WALL = lambda n, tint, sc=.6: mat(n, 'painted_plaster_wall', tint, sc, bump=1.3)
CEM = lambda: mat('cem', 'concrete_wall_006', (1.9, 1.9, 1.9), .7)

def teal(st):      # plaster box, tin gable
    w, d, h = 1.66, .9, 1.02; wall = mat('teal', 'blue_plaster_weathered', (.75, 1.1, 1.05), .7); box(0, 0, 0, w + .1, d + .1, .09, CEM())
    shell(w, d, .09, h, wall, .26, .3, .8, .62); window(.26, -d / 2, .3, .8, .62, st, 1); door(-.52, -d / 2, .09, .74, mat('d1', tint=(.5, .1, .05))); steps(-.52, -d / 2 - .02, .09, CEM(), 1)
    ends(w, d, h + .09, .3, wall); gable(w, d, h + .09, .3, .1, TIN()); plant(.85, -.68, .9, 3)
def stilts(st):    # bamboo house on posts, nipa roof
    w, d, h, z = 1.44, .86, .9, .34; wall = mat('bam', 'bamboo_wall', (1.35, 1.2, 1), 1.1)
    for x in (-.62, 0, .62):
        for y in (-.42, .42): rod((x, y, 0), (x, y, z), .045, wood())
    box(0, 0, z - .05, w + .16, d + .12, .06, wood()); shell(w, d, z, h, wall, -.16, z + .16, .78, .6); window(-.16, -d / 2, z + .16, .78, .6, st, 3)
    door(.48, -d / 2, z, .66, wood(), .24)
    for i in range(5): box(.48, -d / 2 - .12 - i * .075, z - .09 - i * .075, .28, .05, .025, wood())
    ends(w, d, z + h, .42, wall); m = NIPA(); rise, over = .42, .15; sl = math.atan2(rise, d / 2); ln = (d / 2 + over) / math.cos(sl)
    for e in (0, 1):
        for j in range(5):
            o = box(0, 0, 0, w + .42 - j * .02, ln * .3, .035, m, bevel=.012); q = ln * (.14 + .19 * j); s = -1 if e == 0 else 1
            o.location = (0, s * q * math.cos(sl), z + h + rise + .05 - q * math.sin(sl) + .012 * j); o.rotation_euler = (sl * -s - .09 * -s, 0, 0)
    rod((-w / 2 - .22, 0, z + h + rise + .05), (w / 2 + .22, 0, z + h + rise + .05), .05, m); rod((-.85, -.6, 0), (-.85, -.6, .02), .13, mat('jar', tint=(.2, .07, .04))); ball(-.85, -.6, .14, .15, mat('jar'), (1, 1, 1.05))
def pink(st):      # gable towards us, red tin
    w, d, h = 1.44, .92, 1.06; wall = mat('pink', 'peeling_painted_wall', (1.25, .85, .85), .55); box(0, 0, 0, w + .1, d + .1, .1, CEM())
    shell(w, d, .1, h, wall, .19, .34, .78, .62); window(.19, -d / 2, .34, .78, .62, st, 0); door(-.51, -d / 2, .1, .72, mat('d2', tint=(.6, .62, .58)), .24)
    ends(w, d, h + .1, .5, wall, True); gable(w, d, h + .1, .5, .13, RED(), True); plant(.8, -.64, .8, 5); plant(-.8, -.62, .65, 8)
def yellow(st):    # lean-to roof, hollow blocks, dish
    w, d, h = 1.56, .86, .98; wall = WALL('yellow', (1.25, .82, .28)); box(0, 0, 0, w + .1, d + .1, .08, CEM()); shell(w, d, .08, h, wall, -.24, .28, .8, .6); window(-.24, -d / 2, .28, .8, .6, st, 4)
    door(.5, -d / 2, .08, .72, mat('d3', tint=(.05, .2, .38))); v = [(-w / 2 + .02, -d / 2, h), (-w / 2 + .02, d / 2, h), (-w / 2 + .02, d / 2, h + .24), (w / 2 - .02, -d / 2, h), (w / 2 - .02, d / 2, h), (w / 2 - .02, d / 2, h + .24)]
    mesh(v, [(0, 1, 2), (3, 4, 5)], wall, False); sheet(0, d / 2 + .1, h + .33, w + .2, d + .26, math.atan2(.22, d), RUST(), waves=9)
    for x, y in ((-.5, .1), (.3, -.2), (.1, .3)):  # tyres hold the tin down
        bpy.ops.mesh.primitive_torus_add(major_radius=.12, minor_radius=.04, location=(x, y, h + .22 + .24 * y), rotation=(.24, 0, 0)); own(bpy.context.object, mat('tyre', tint=(.02, .02, .022), rough=.9), True)
    rod((-.86, -.45, 0), (-.86, -.45, .36), .15, mat('drum', tint=(.03, .14, .42), rough=.4)); rod((-.86, -.45, .36), (-.86, -.45, .362), .13, dark())
def green(st):     # planks and a green hip-ish roof with an awning
    w, d, h = 1.6, .86, 1.02; wall = mat('greenw', 'weathered_planks', (1.2, 2.1, 1.35), .9, mix=.4); box(0, 0, 0, w + .08, d + .08, .1, CEM()); shell(w, d, .1, h, wall, .26, .3, .78, .62); window(.26, -d / 2, .3, .78, .62, st, 2)
    door(-.48, -d / 2, .1, .72, mat('d4', tint=(.62, .5, .3))); ends(w, d, h + .1, .28, wall); gable(w, d, h + .1, .28, .1, GREEN())
    for i in range(4): rod((-1.02, -.3, 0), (-1.02, -.3, 1.05), .018, wood())
    rod((-1.02, -.3, 1.02), (-.76, -.36, 1.0), .006, dark()); plant(.9, -.62, .75, 12)
def lilac(st):     # two storeys of a small house: stone below, wood above
    w, d, z, h = 1.44, .84, .42, .9; wall = mat('stone', 'concrete_wall_006', (2.2, 2.0, 1.85), .8); up = mat('white', 'weathered_planks', (2.5, 2.45, 2.7), .9, mix=.25)
    box(0, 0, 0, w - .06, d - .06, z, wall); door(-.38, -d / 2 + .03, 0, .34, wood(), .26); box(.3, -d / 2 + .02, .16, .4, .03, .2, dark(), bevel=0)
    for i in range(7): rod((.12 + i * .06, -d / 2, .15), (.12 + i * .06, -d / 2, .37), .008, mat('iron', tint=(.03, .03, .035), rough=.5, metal=.8))
    box(0, -.03, z, w + .12, d + .14, .06, wood()); shell(w, d, z + .06, h, up, 0, z + .2, .86, .6); window(0, -d / 2, z + .2, .86, .6, st, 5); m = RUST(); top = z + .06 + h
    gable(w, d, top, .28, .12, m); ends(w, d, top, .28, up); plant(.78, -.6, .8, 21)
def target(st):    # the one it's about: blue house with a big paper star
    w, d, h = 1.5, .92, 1.06; wall = WALL('blue', (.16, .3, .85)); trim = WALL('trim', (1.5, 1.5, 1.45)); box(0, 0, 0, w + .1, d + .1, .1, CEM()); shell(w, d, .1, h, wall, 0, .3, .8, .62); window(0, -d / 2, .3, .8, .62, st, 7)
    for e in (-1, 1): box(e * (w / 2 - .03), -d / 2 - .01, .1, .1, .06, h, trim)
    ends(w, d, h + .1, .5, wall, True); gable(w, d, h + .1, .5, .13, TIN(), True)
    v, on = [(0, -.05, 0), (0, .05, 0)], []
    for i in range(10): a = math.pi / 2 + i * math.pi / 5; q = .27 if i % 2 == 0 else .12; v.append((math.cos(a) * q, 0, math.sin(a) * q))
    f = [(c, 2 + i, 2 + (i + 1) % 10) for i in range(10) for c in (0, 1)]; o = mesh(v, f, mat('star', tint=(.75, .0, .0), rough=.6), False); o.location = (0, -d / 2 - .2, h + .32); lamp(0, -d / 2 - .5, h + .34, 1.6, (1, .5, .3)); plant(-.84, -.62, .8, 31); plant(.84, -.62, .8, 32)
def store(st):     # sari-sari store: grille, sachets, always open
    w, d, h = 1.6, .84, 1.02; wall = WALL('storew', (1.35, .3, .2)); shell(w, d, .06, h, wall, 0, .42, 1.2, .5); f = -d / 2; box(0, f - .08, .36, 1.36, .24, .06, wood()); iron = mat('iron', tint=(.03, .03, .035), rough=.5, metal=.8)
    r = random.Random(4); cols = [(.85, .1, .06), (.95, .6, .04), (.08, .4, .75), (.1, .5, .2), (.85, .85, .8), (.8, .2, .5)]
    for row in range(3):
        for i in range(12): c = r.randrange(6); box(-.52 + i * .095, f + .12 + row * .06, .5 + row * .1 + .12 * (row == 2), .07, .03, .12, mat(f'pk{c}', tint=cols[c], rough=.4), bevel=0)
    for i in range(9): c = r.randrange(6); box(-.5 + i * .125, f - .02, .78, .07, .012, .13, mat(f'pk{c}', tint=cols[c], rough=.4), bevel=0)
    for i in range(3): c = i; rod((-.45 + i * .14, f - .1, .42), (-.45 + i * .14, f - .1, .53), .045, mat(f'jarl{c}', tint=cols[c], rough=.2))
    for i in range(7): rod((-.6 + i * .2, f - .005, .42), (-.6 + i * .2, f - .005, .92), .007, iron)
    lamp(.1, f + .2, .88, 7 if st != 'heard' else 13, (1, .86, .62) if st != 'heard' else (1, .5, .16))
    if st == 'heard': person(.36, f + .03, .44, 6, 1.05); person(-.18, f - .1, .4, 1, 1.05); lamp(.1, f - .8, .5, 6, (1, .55, .24), .2)
    for i in range(8): sheet(-.77 + i * .22, f + .03, 1.14, .22, .42, .5, mat('aw1', tint=(.85, .8, .7), rough=.8) if i % 2 else mat('aw2', tint=(.75, .06, .05), rough=.8), waves=1, amp=0)
    sheet(0, d / 2 + .08, h + .28, w + .2, d + .2, .14, TIN(), waves=9); box(0, f - .1, h + .2, 1.3, .03, .27, mat('sign', tint=(.95, .7, .05), rough=.5), (-.25, 0, 0)); c = bpy.data.curves.new('t', 'FONT'); c.body = 'SARI-SARI'; c.align_x = 'CENTER'; c.size = .215; c.extrude = .008
    if FONT: c.font = bpy.data.fonts.load(FONT, check_existing=True)
    o = bpy.data.objects.new('t', c); S.collection.objects.link(o); own(o, mat('ink', tint=(.55, .02, .02), rough=.5)); o.location = (0, f - .137, h + .265); o.rotation_euler = (math.pi / 2 - .25, 0, 0); box(-.95, -.35, 0, .2, .2, .26, mat('crate', tint=(.65, .05, .04), rough=.5))
def chapel(st):    # kapilya: white front, cross, bell
    w, d, h = 1.36, .92, 1.06; wall = WALL('white2', (1.5, 1.46, 1.36)); box(0, 0, 0, w + .2, d + .2, .1, CEM()); shell(w, d, .1, h, wall, 0, .28, .72, .64); window(0, -d / 2, .28, .72, .64, st, 8); steps(0, -d / 2 - .06, .1, CEM(), 2, .7)
    f = -d / 2 + .02; mesh([(-w / 2 - .06, f - .04, h + .1), (w / 2 + .06, f - .04, h + .1), (.2, f - .04, h + .56), (.2, f - .04, h + .8), (-.2, f - .04, h + .8), (-.2, f - .04, h + .56)], [(0, 1, 2, 3, 4, 5)], wall, False).modifiers.new('s', 'SOLIDIFY').thickness = .1
    gable(w, d - .1, h + .1, .42, .05, RED(), True); box(0, f - .11, h + .5, .2, .02, .2, dark(), bevel=0); ball(0, f - .13, h + .6, .07, mat('bell', tint=(.75, .5, .12), rough=.3, metal=1), (1, .6, 1))
    m = mat('cross', tint=(.9, .85, .7), rough=.6); box(0, f, h + .88, .05, .05, .34, m); box(0, f, h + 1.05, .2, .05, .05, m)

def leafblade(base, ang, ln, w, lift, droop, m):
    v, f, n = [], [], 9
    for i in range(n + 1):
        t = i / n; r = ln * t * (1 - .18 * droop * t); z = base[2] + lift * t * ln - droop * t * t * ln; ww = w * math.sin(math.pi * min(1, t * .93 + .07)) ** .7; c, s = math.cos(ang), math.sin(ang); x, y = base[0] + c * r, base[1] + s * r
        v += [(x - s * ww, y + c * ww, z - ww * .35), (x, y, z), (x + s * ww, y - c * ww, z - ww * .35)]
        if i: a = i * 3; f += [(a - 3, a - 2, a + 1, a), (a - 2, a - 1, a + 2, a + 1)]
    mesh(v, f, m)
def banana(st):
    r = random.Random(3); g = mat('bleaf', tint=(.1, .3, .06), rough=.42); t = mat('btrunk', tint=(.2, .2, .08), rough=.8)
    for x, y, k in ((-.1, .1, 1), (.42, -.2, .7), (-.5, -.3, .6)):
        rod((x, y, 0), (x + .03, y, .62 * k), .08 * k, t, .05 * k); q = r.random() * 6
        for i in range(8): leafblade((x + .03, y, .6 * k), q + i * 2.4, (.85 + r.random() * .25) * k, .14 * k, 1.05 - i * .06, 1.15 + r.random() * .3, g)
def palm(st):
    r = random.Random(9); g = mat('pleaf', tint=(.08, .22, .06), rough=.45); t = mat('ptrunk', tint=(.22, .16, .1), rough=.9)
    p = [(-.28 + .3 * (i / 7) ** 1.6, .1, 1.5 * i / 7) for i in range(8)]
    for a, b in zip(p, p[1:]): rod(a, b, .07 - .003 * p.index(a), t)
    for i in range(11):
        a = i * 2.4; ln = .85 + r.random() * .15; c, s = math.cos(a), math.sin(a)
        for j in range(3, 17): u = j / 16; q = (p[-1][0] + c * ln * u, p[-1][1] + s * ln * u, 1.5 + .45 * u * ln - .85 * u * u * ln); [leafblade(q, a + e * (1.0 - .3 * u), .27 * (1.15 - u * .6), .018, 0, .7, g) for e in (-1, 1)]
    for i in range(4): ball(.02 + .09 * math.cos(i * 1.7), .1 + .09 * math.sin(i * 1.7), 1.42, .065, mat('nut', tint=(.18, .2, .05), rough=.5))
def trike(st):     # tricycle
    y, chrome, blk = mat('ty', tint=(.03, .22, .5), rough=.25), mat('chrome', tint=(.7, .7, .72), rough=.2, metal=1), mat('tyre', tint=(.02, .02, .022), rough=.9)
    def wheel(x, yy, r=.16): bpy.ops.mesh.primitive_torus_add(major_radius=r - .03, minor_radius=.035, location=(x, yy, r), rotation=(0, math.pi / 2, 0)); own(bpy.context.object, blk, True); rod((x - .02, yy, r), (x + .02, yy, r), r * .6, chrome)
    wheel(-.34, -.42); wheel(-.34, .42); wheel(.52, .1, .14); box(.18, -.02, .15, .56, .78, .3, y, bevel=.05); box(.18, .3, .45, .56, .1, .42, y, bevel=.03); box(.02, -.02, .9, .98, .96, .05, mat('troof', tint=(.85, .75, .1), rough=.4), bevel=.03)
    for x, yy in ((-.08, -.36), (.44, -.36), (.44, .34)): rod((x, yy, .4), (x, yy, .9), .014, chrome)
    box(-.34, 0, .3, .14, .5, .16, mat('seat', tint=(.03, .03, .03), rough=.5), bevel=.05); box(-.34, -.22, .36, .16, .22, .16, mat('tank', tint=(.6, .04, .04), rough=.25), bevel=.06); rod((-.52, -.36, .62), (-.16, -.36, .62), .014, chrome); ball(-.34, -.46, .52, .06, chrome); box(.18, -.42, .3, .4, .02, .1, chrome)
def laundry(st):   # clothes line
    r = random.Random(2)
    for x in (-.95, .95): rod((x, 0, 0), (x, 0, 1.0), .028, wood())
    rod((-.95, 0, .96), (.95, 0, .96), .006, dark()); cols = [(.8, .8, .76), (.75, .1, .1), (.1, .3, .6), (.85, .55, .08), (.7, .7, .68), (.15, .42, .3)]; x = -.78
    for i, c in enumerate(cols):
        w, h = .2 + r.random() * .1, .3 + r.random() * .22; v, f = [], []
        for j in range(5):
            for q in range(9): v.append((x + w * q / 8, .03 * math.sin(q * 1.7 + i) * j / 4, .95 - h * j / 4))
        for j in range(4):
            for q in range(8): a = j * 9 + q; f.append((a, a + 1, a + 10, a + 9))
        mesh(v, f, mat(f'l{i}', tint=c, rough=.95)); x += w + .05
def well(st):      # poso: hand pump, drum, basins
    rod((0, 0, 0), (0, 0, .05), .5, CEM()); g = mat('pump', tint=(.05, .3, .14), rough=.4); rod((0, .1, .05), (0, .1, .55), .06, g); rod((0, .1, .5), (0, -.14, .44), .03, g); rod((0, .1, .55), (.1, .42, .72), .018, g); rod((0, -.18, .05), (0, -.18, .2), .11, mat('pail', tint=(.75, .1, .08), rough=.4), .14)
    rod((-.34, .1, .05), (-.34, .1, .42), .15, mat('drum', tint=(.03, .14, .42), rough=.4)); rod((.36, -.12, .05), (.36, -.12, .14), .17, mat('basin', tint=(.8, .75, .65), rough=.4), .21)

THINGS = {n: ('open', 'heard', 'shut') for n in ('teal', 'stilts', 'pink', 'yellow', 'green', 'lilac', 'target', 'chapel')}; THINGS['store'] = ('open', 'heard')
for n in ('banana', 'palm', 'trike', 'laundry', 'well'): THINGS[n] = ('open',)

# moon, night sky, camera
sun = bpy.data.lights.new('moon', 'SUN'); sun.energy = 1.5; sun.color = (.52, .68, 1); sun.angle = .05; o = bpy.data.objects.new('moon', sun); o.rotation_euler = (math.radians(46), math.radians(-30), 0); S.collection.objects.link(o)
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.1, .17, .42, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .6
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = SPAN; cam.rotation_euler = (TILT, 0, 0)
aim = Vector((0, 0, .56)); cam.location = aim + Vector((0, -math.sin(TILT), math.cos(TILT))) * 12
bpy.ops.mesh.primitive_plane_add(size=9); FLOOR = bpy.context.object; FLOOR.data.materials.append(mat('floor', 'brown_mud_leaves_01', (1, 1, 1), .5))
YAW = dict(teal=5, stilts=-7, pink=6, yellow=-5, green=7, lilac=-6, target=0, store=0, chapel=0)

def clear():
    global ROOT
    if ROOT:
        for c in list(ROOT.children_recursive): bpy.data.objects.remove(c, do_unlink=True)
        bpy.data.objects.remove(ROOT, do_unlink=True)
    ROOT = bpy.data.objects.new('root', None); S.collection.objects.link(ROOT)
def shot(name): S.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)

def ground(px=768, world=4.2):  # a piece of ground that repeats without a seam: straight down, tufts wrapped round the edges
    clear(); FLOOR.is_shadow_catcher = False; r = random.Random(11); S.render.film_transparent = False; S.render.resolution_x = S.render.resolution_y = px
    cam.rotation_euler = (0, 0, 0); cam.location = (0, 0, 12); cam.data.ortho_scale = world; FLOOR.data.materials.clear()
    FLOOR.data.materials.append(mat('g1', 'brown_mud_leaves_01', (.95, 1.15, .75), 2 / world)); gs = [mat(f'blade{i}', tint=c, rough=.6) for i, c in enumerate(((.08, .17, .035), (.12, .21, .05), (.05, .13, .045)))]
    v, f, k = ([], [], []), ([], [], []), 0
    for _ in range(520):
        cx, cy, q, m = r.uniform(-.5, .5) * world, r.uniform(-.5, .5) * world, r.uniform(.5, 1.15), r.randrange(3)
        bl = [(r.random() * 6.28, r.uniform(.07, .17) * q, r.uniform(.05, .13) * q) for _ in range(12)]
        for ox in (-1, 0, 1):
            for oy in (-1, 0, 1):
                x, y = cx + ox * world, cy + oy * world
                if max(abs(x), abs(y)) > world / 2 + .3: continue
                for a, ln, up in bl: n = len(v[m]); c, s = math.cos(a), math.sin(a); v[m].extend([(x - s * .011, y + c * .011, 0), (x + s * .011, y - c * .011, 0), (x + c * ln, y + s * ln, up)]); f[m].append((n, n + 1, n + 2))
    for m in range(3): mesh(v[m], f[m], gs[m], False)
    shot('ground'); clear(); FLOOR.data.materials.clear(); FLOOR.data.materials.append(mat('g2', 'grass_path_2', (1.1, .95, .8), 2 / world)); shot('path')

def signs():  # empty painted boards, straight on; the words are set by the page
    S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; S.view_settings.exposure = 0
    sun.color = (1, .95, .86); sun.energy = 2.6; sky = S.world.node_tree.nodes['Background']; sky.inputs[0].default_value = (.8, .82, .9, 1); sky.inputs[1].default_value = .45
    cam.rotation_euler = (0, 0, 0); cam.location = (0, 0, 12); nail = mat('nail', tint=(.25, .24, .22), rough=.4, metal=1)
    for name, w, h, px, tint, big in (('board', 3.0, 1.64, 960, (1.0, .62, .02), True), ('key', 1.7, .5, 420, (1.0, .62, .02), False), ('key2', 1.7, .5, 420, (.86, .84, .76), False)):
        clear(); pad = .12; W, H = w + pad * 2, h + pad * 2; S.render.resolution_x = px; S.render.resolution_y = round(px * H / W); cam.data.ortho_scale = W; FLOOR.is_shadow_catcher = True
        paint = mat('paint' + name, 'painted_plaster_wall', tint, .8, bump=.5, mix=0)
        n = 4 if big else 1
        for i in range(n): box(0, -h / 2 + h * (i + .5) / n, .03, w, h / n - (.006 if big else 0), .06, paint, bevel=.014)
        if big:
            red = mat('trim', 'painted_plaster_wall', (.62, .015, .02), .8, bump=.5, mix=0)
            for s in (-1, 1): box(0, s * (h / 2 - .045), .06, w, .09, .055, red, bevel=.014); box(s * (w / 2 - .045), 0, .06, .09, h - .18, .055, red, bevel=.014)
        ix, iy, z = w / 2 - (.045 if big else .07), h / 2 - (.045 if big else .07), .115 if big else .09
        for sx in (-1, 1):
            for sy in (-1, 1): ball(sx * ix, sy * iy, z, .022, nail, (1, 1, .5))
        shot(name)

if __name__ == '__main__':
    if ONLY == ['signs']: signs(); sys.exit()
    if ONLY == ['ground']: ground(); sys.exit()
    for name, states in THINGS.items():
        if ONLY and name not in ONLY: continue
        for st in states:
            clear(); globals()[name](st); ROOT.rotation_euler = (0, 0, math.radians(YAW.get(name, 0))); FLOOR.is_shadow_catcher = True; shot(f'{name}-{st}'); print('done', name, st, flush=True)
