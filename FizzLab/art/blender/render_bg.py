"""Render the Fizz Lab background plate (landscape stage, 1280x780 design px) with Blender.
Usage:  blender --background --factory-startup --python render_bg.py -- <outdir> [plate|decor]
Stage coordinates map to Blender as  x_px/100 -> X,  y_px/100 -> -Z  (Y is depth, camera looks +Y),
so every prop lands exactly where the game's layout expects it. Everything is modelled from code."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector
import fizzkit as K

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'out')
WHAT = argv[1:] or ['plate', 'decor']
os.makedirs(OUT, exist_ok=True)
SCALE = 2   # output pixels per design pixel


def P(x, y, d=0.0):
    """stage px -> Blender location (d = depth, + is further from the camera)."""
    return Vector((x / 100, d, -y / 100))


def scene(transparent, box=(0, 0, 1280, 780)):
    """box = the stage px rectangle (x0, y0, x1, y1) the camera frames."""
    bw, bh = box[2] - box[0], box[3] - box[1]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y = bw * SCALE, bh * SCALE
    sc.render.film_transparent = transparent
    try:
        sc.view_settings.view_transform = 'Standard'
    except TypeError:
        pass
    for k, v in (('taa_render_samples', 96), ('use_raytracing', True), ('use_gtao', True), ('use_shadows', True)):
        try:
            setattr(sc.eevee, k, v)
        except (AttributeError, TypeError):
            pass
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (0.02, 0.015, 0.04, 1); bg.inputs['Strength'].default_value = 1.0
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam)
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(bw, bh) / 100
    cam.location = P((box[0] + box[2]) / 2, (box[1] + box[3]) / 2, -30); cam.rotation_euler = (math.radians(90), 0, 0)
    cam.data.clip_end = 100
    sc.camera = cam
    return sc


def area(name, loc, power, size, col, target):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = power; d.size = size; d.color = col
    o = bpy.data.objects.new(name, d); bpy.context.scene.collection.objects.link(o); o.location = loc
    K.look_at(o, target); return o


def point(name, loc, power, col, r=0.3):
    d = bpy.data.lights.new(name, 'POINT'); d.energy = power; d.color = col; d.shadow_soft_size = r
    o = bpy.data.objects.new(name, d); bpy.context.scene.collection.objects.link(o); o.location = loc; return o


def box(name, a, b, d0, d1, mat, bevel=0.0):
    """Axis box between stage px corners a=(x,y) and b=(x,y), depth d0..d1 (Blender units)."""
    p0, p1 = P(*a), P(*b)
    c = (p0 + p1) / 2; c.y = (d0 + d1) / 2
    bpy.ops.mesh.primitive_cube_add(location=c)
    o = bpy.context.active_object; o.name = name
    o.scale = (abs(p1.x - p0.x) / 2, abs(d1 - d0) / 2, abs(p1.z - p0.z) / 2)
    o.data.materials.append(mat)
    if bevel:
        bpy.ops.object.transform_apply(scale=True)
        m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = 3
    return o


def random_tint(name, base, var):
    """Material whose colour varies per object (bricks, books)."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = K.bsdf_of(m)
    info = nt.nodes.new('ShaderNodeObjectInfo'); ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = K.srgb(base); ramp.color_ramp.elements[1].color = K.srgb(var)
    nt.links.new(info.outputs['Random'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    K.setin(b, 'Roughness', 0.85)
    return m


def lathe_at(name, prof, mat, cx, cy, d=0.0, steps=64):
    """Revolve (radius_px, y_px) around a vertical axis at stage x=cx; y in stage px."""
    bm = bmesh.new(); rings = []
    for k in range(steps):
        a = k / steps * 2 * math.pi
        rings.append([bm.verts.new((r / 100 * math.cos(a), r / 100 * math.sin(a), -(y - cy) / 100)) for r, y in prof])
    for k in range(steps):
        r0, r1 = rings[k], rings[(k + 1) % steps]
        for i in range(len(prof) - 1):
            bm.faces.new((r0[i], r1[i], r1[i + 1], r0[i + 1]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.location = P(cx, cy, d); o.data.materials.append(mat)
    return o


def glow_liquid(name, col, strength=1.2):
    m = K.gummy(name, col, col, sss=0.5, rough=0.08, coat=0.0)
    K.setin(K.bsdf_of(m), 'Emission Color', K.srgb(col)); K.setin(K.bsdf_of(m), 'Emission Strength', strength)
    return m


def bubbles(cx, y0, y1, w, n, d, mat, rmin=2.5, rmax=7, seed=1):
    rnd = random.Random(seed)
    for i in range(n):
        x = cx + rnd.uniform(-w, w); y = rnd.uniform(y1, y0); r = rnd.uniform(rmin, rmax)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r / 100, location=P(x, y, d), segments=16, ring_count=8)
        o = bpy.context.active_object; o.data.materials.append(mat)
        for p in o.data.polygons: p.use_smooth = True


# ---------------------------------------------------------------- shared lab wall (plate + wide-screen tile)
BW, BH, GAP = 96, 46, 5          # brick size and mortar gap (stage px)
RAIL_Y, WAIN_TOP, COUNTER_Y = 518, 536, 700
TILE_W = 384                     # repeats every 4 bricks and 3 wainscot panels


def colour_mat(name, rough=0.85, grain=0.0):
    """Base colour comes from each object's own colour, so repeated tiles can share exact colours.
    grain > 0 adds a wood grain that darkens the colour in bands."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = K.bsdf_of(m)
    info = nt.nodes.new('ShaderNodeObjectInfo')
    if grain:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        wave = nt.nodes.new('ShaderNodeTexWave'); wave.wave_type = 'BANDS'; wave.bands_direction = 'X'
        wave.inputs['Scale'].default_value = 3.0; wave.inputs['Distortion'].default_value = 8.0; wave.inputs['Detail'].default_value = 6.0
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 1 - grain; mr.inputs['To Max'].default_value = 1.0
        mul = nt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1.0
        nt.links.new(tc.outputs['Object'], wave.inputs['Vector']); nt.links.new(wave.outputs['Fac'], mr.inputs['Value'])
        nt.links.new(info.outputs['Color'], mul.inputs['A']); nt.links.new(mr.outputs['Result'], mul.inputs['B'])
        nt.links.new(mul.outputs['Result'], b.inputs['Base Color'])
    else:
        nt.links.new(info.outputs['Color'], b.inputs['Base Color'])
    K.setin(b, 'Roughness', rough)
    return m


def h01(*k):
    v = 2166136261
    for x in k:
        v = ((v ^ (x & 0xffffffff)) * 16777619) & 0xffffffff
    return v / 0xffffffff


def lerp_col(a, b, t):
    ca, cb = K.srgb(a), K.srgb(b)
    return tuple(ca[i] + (cb[i] - ca[i]) * t for i in range(3)) + (1.0,)


def lab_wall(xa, xb, ya, wrap=None):
    """Bricks from x xa..xb, y ya down to the chair rail, mortar behind, wainscot below the rail."""
    box('mortar', (xa - 60, ya - 60), (xb + 60, COUNTER_Y + 20), 0.55, 0.6, K.plastic('mortar', '#120c22', rough=0.95, coat=0.0))
    bm = colour_mat('brick')
    per = (wrap // BW) if wrap else None
    for row in range(math.floor(ya / BH) - 1, math.ceil(WAIN_TOP / BH) + 1):
        off = (row % 2) * BW / 2
        for col in range(math.floor(xa / BW) - 1, math.ceil(xb / BW) + 2):
            key = col % per if per else col
            x0 = col * BW - off + GAP / 2; y0 = row * BH + GAP / 2
            o = box('brick', (x0, y0), (x0 + BW - GAP, y0 + BH - GAP), 0.3 + (h01(key, row, 1) - 0.4) * 0.05, 0.55, bm, bevel=0.035)
            o.color = lerp_col('#1a1333', '#2d2152', h01(key, row))
    # wainscot: dark backing, raised panels every 128 px, a chair rail on top
    wd = K.plastic('wain', '#1e110a', rough=0.6, coat=0.2)
    box('wainBack', (xa - 60, WAIN_TOP - 4), (xb + 60, COUNTER_Y), 0.18, 0.6, wd)
    pm = colour_mat('panel', rough=0.45, grain=0.35)
    for i in range(math.floor(xa / 128) - 1, math.ceil(xb / 128) + 1):
        x = i * 128
        o = box('panel', (x + 10, WAIN_TOP + 18), (x + 118, COUNTER_Y - 14), 0.08, 0.2, pm, bevel=0.03)
        o.color = lerp_col('#3c2213', '#48291a', h01(i % 3 if wrap else i, 7))
    box('chairRail', (xa - 60, RAIL_Y), (xb + 60, WAIN_TOP), -0.02, 0.3, K.plastic('railw', '#5e3820', rough=0.35, coat=0.5), bevel=0.025)


def counter_and_pipe(xa, xb, brackets=()):
    wood = K.plastic('wood', '#5a3320', rough=0.55, coat=0.25)
    box('counter', (xa - 60, COUNTER_Y), (xb + 60, COUNTER_Y + 400), -0.8, 0.3, wood, bevel=0.03)
    box('lip', (xa - 60, COUNTER_Y - 4), (xb + 60, COUNTER_Y + 12), -0.85, 0.3, K.plastic('lip', '#7a4a2c', rough=0.45, coat=0.4), bevel=0.02)
    cu = K.plastic('copper', '#d9824a', rough=0.28, metal=0.9, coat=0.3)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.13, depth=(xb - xa + 200) / 100, location=P((xa + xb) / 2, 28, 0.1), rotation=(0, math.radians(90), 0), vertices=48)
    pipe = bpy.context.active_object; pipe.data.materials.append(cu)
    for q in pipe.data.polygons:
        q.use_smooth = True
    for x in brackets:
        box('bracket', (x - 16, 8), (x + 16, 48), -0.12, 0.3, K.plastic('br', '#8a4a22', rough=0.45, metal=0.7, coat=0.2), bevel=0.03)
    return cu


def valve(x, y, cu):
    """Red valve wheel on a short stem in front of the pipe."""
    red = K.plastic('valve', '#c0392b', rough=0.3, metal=0.3, coat=0.7)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.04, depth=0.3, location=P(x, y, -0.1), rotation=(math.radians(90), 0, 0), vertices=24)
    bpy.context.active_object.data.materials.append(cu)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.16, minor_radius=0.03, major_segments=48, minor_segments=12, location=P(x, y, -0.28), rotation=(math.radians(90), 0, 0))
    bpy.context.active_object.data.materials.append(red)
    for a in (0, 60, 120):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.018, depth=0.32, location=P(x, y, -0.28), rotation=(math.radians(90), math.radians(a), 0), vertices=12)
        o = bpy.context.active_object; o.rotation_euler = (0, math.radians(a), 0); o.data.materials.append(red)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.045, location=P(x, y, -0.3), segments=16, ring_count=8)
    bpy.context.active_object.data.materials.append(red)


def pressure_gauge(x, y, cu):
    """Little round pressure gauge hanging under the pipe."""
    bpy.ops.mesh.primitive_cylinder_add(radius=0.035, depth=(y - 28) / 100, location=P(x, (y + 28) / 2, 0.0), vertices=16)
    bpy.context.active_object.data.materials.append(cu)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.2, minor_radius=0.035, major_segments=48, minor_segments=12, location=P(x, y + 22, -0.1), rotation=(math.radians(90), 0, 0))
    bpy.context.active_object.data.materials.append(K.plastic('gbr', '#e2a94c', rough=0.25, metal=0.8, coat=0.4))
    bpy.ops.mesh.primitive_cylinder_add(radius=0.2, depth=0.03, location=P(x, y + 22, -0.08), rotation=(math.radians(90), 0, 0), vertices=48)
    bpy.context.active_object.data.materials.append(K.plastic('gface', '#f4ecd6', rough=0.4, coat=0.8))
    bpy.ops.mesh.primitive_cube_add(size=1, location=P(x + 4, y + 18, -0.11))
    n = bpy.context.active_object; n.scale = (0.012, 0.005, 0.07); n.rotation_euler = (0, math.radians(-40), 0)
    n.data.materials.append(K.plastic('needle', '#c0392b', rough=0.4))


def wall_tile():
    """Seamless wall strip for the wide-screen margins (#world): no local lights, so it repeats cleanly."""
    scene(False, (0, -200, TILE_W, 1000))
    lab_wall(0, TILE_W, -200, wrap=TILE_W)
    counter_and_pipe(0, TILE_W)
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 1.6; sun.angle = 0.6; sun.color = (1.0, 0.88, 0.78)
    so = bpy.data.objects.new('sun', sun); bpy.context.scene.collection.objects.link(so)
    so.rotation_euler = (math.radians(60), 0, math.radians(-20))


# ---------------------------------------------------------------- the plate
def plate():
    scene(False)
    lab_wall(0, 1280, -60)
    cu = counter_and_pipe(0, 1280, brackets=(164, 574, 1194))
    valve(1068, 28, cu)
    pressure_gauge(1238, 40, cu)
    # the left side stays clear: the lab scientist (a separate image in the game) stands there.
    # His flask glows green against the wall, and a soft warm pool of light sits behind him.
    point('flaskGlow', P(60, 390, -0.9), 220, (0.5, 1.0, 0.35), r=0.5)
    point('docWarm', P(150, 520, -1.4), 160, (1.0, 0.8, 0.6), r=0.9)
    # lights: warm lamp top left, cool right, purple glow by the Hidden Lab door
    area('lamp', P(240, -220, -6), 1500, 5, (1.0, 0.82, 0.6), P(300, 260, 0.4))
    area('fill', P(1100, 200, -8), 350, 8, (0.7, 0.75, 1.0), P(900, 420, 0.4))
    point('door', P(1060, 600, -0.6), 260, (0.75, 0.45, 1.0), r=0.8)
    # centre stays darker: the slot frame covers it
    area('rim', P(640, 900, -6), 150, 10, (0.55, 0.4, 1.0), P(640, 600, 0.4))


# ---------------------------------------------------------------- portrait plate (phones: 780 x 1350 stage)
# Phone layout (measured in the game): logo top centre (293-512 x 25-201), rail at y 200, slot 314-913,
# buy/spin row 962-1076, bar 1110-1210, floor line at 1082. Props go in the free corners.
PORTRAIT_BOX = (0, -80, 780, 1430)


def bottle_set(x0, shelf_y, wood, glass, seed):
    """A short shelf with three bottles on it (x0 = left end, stage px)."""
    box('shelf', (x0, shelf_y), (x0 + 270, shelf_y + 16), -0.5, 0.3, wood, bevel=0.02)
    for x in (x0 + 40, x0 + 230):
        box('arm', (x - 6, shelf_y + 16), (x + 6, shelf_y + 40), -0.3, 0.3, wood, bevel=0.01)
    cols = [('#3fa9ff', '#ff5fa8', '#ffd23f'), ('#8b4dff', '#7dff3a', '#ff7a1a')][seed]
    y = shelf_y - 2
    cork = K.plastic('cork%d' % seed, '#c98a52', rough=0.7, coat=0.0)
    lathe_at('a', [(0, y), (20, y), (22, y - 4), (22, y - 54), (14, y - 68), (9, y - 74), (9, y - 92), (0, y - 92)], glass, x0 + 50, 0, d=-0.2)
    lathe_at('al', [(0, y - 2), (18, y - 2), (18, y - 44), (0, y - 44)], glow_liquid('a%d' % seed, cols[0], 1.0), x0 + 50, 0, d=-0.2)
    lathe_at('ac', [(0, y - 88), (11, y - 88), (12, y - 104), (0, y - 104)], cork, x0 + 50, 0, d=-0.2)
    prof = [(0, y)] + [(30 * math.sin(t), y - 28 + 30 * math.cos(math.pi - t)) for t in [i / 24 * math.pi * 0.86 for i in range(1, 25)]]
    prof += [(9, y - 54), (9, y - 74), (0, y - 74)]
    lathe_at('b', prof, glass, x0 + 125, 0, d=-0.2)
    lathe_at('bl', [(0, y - 2), (22, y - 10), (27, y - 26), (0, y - 26)], glow_liquid('b%d' % seed, cols[1], 1.0), x0 + 125, 0, d=-0.2)
    lathe_at('bc', [(0, y - 70), (11, y - 70), (12, y - 84), (0, y - 84)], cork, x0 + 125, 0, d=-0.2)
    lathe_at('c', [(0, y), (8, y - 2), (12, y - 10), (12, y - 94), (14, y - 98), (0, y - 98)], glass, x0 + 200, 0, d=-0.2)
    lathe_at('cl', [(0, y - 2), (10, y - 10), (10, y - 66), (0, y - 66)], glow_liquid('c%d' % seed, cols[2], 1.0), x0 + 200, 0, d=-0.2)


def plate_portrait():
    scene(False, PORTRAIT_BOX)
    x0, y0, x1, y1 = PORTRAIT_BOX
    box('mortar', (x0 - 60, y0 - 60), (x1 + 60, y1 + 60), 0.55, 0.6, K.plastic('mortar', '#120c22', rough=0.95, coat=0.0))
    brick = random_tint('brick', '#191231', '#2a1f4c')
    rnd = random.Random(11)
    bw, bh, gap = 96, 46, 5
    for row in range(-3, 33):
        off = (row % 2) * bw / 2
        for col in range(-1, 10):
            bx0 = col * bw - off + gap / 2; by0 = row * bh + gap / 2
            box('brick', (bx0, by0), (bx0 + bw - gap, by0 + bh - gap), 0.3 + rnd.uniform(-0.02, 0.03), 0.55, brick, bevel=0.035)
    wood = K.plastic('wood', '#5a3320', rough=0.55, coat=0.25)
    box('counter', (x0 - 60, 1082), (x1 + 60, y1 + 60), -0.8, 0.3, wood, bevel=0.03)
    box('lip', (x0 - 60, 1078), (x1 + 60, 1094), -0.85, 0.3, K.plastic('lip', '#7a4a2c', rough=0.45, coat=0.4), bevel=0.02)
    cu = K.plastic('copper', '#d9824a', rough=0.28, metal=0.9, coat=0.3)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.13, depth=10, location=P(390, 28, 0.1), rotation=(0, math.radians(90), 0), vertices=48)
    pipe = bpy.context.active_object; pipe.data.materials.append(cu)
    for p in pipe.data.polygons:
        p.use_smooth = True
    for x in (120, 660):
        box('bracket', (x - 16, 8), (x + 16, 48), -0.12, 0.3, K.plastic('br', '#8a4a22', rough=0.45, metal=0.7, coat=0.2), bevel=0.03)
    glass = K.glass('glass')
    bottle_set(-10, 178, wood, glass, 0)
    bottle_set(520, 178, wood, glass, 1)
    # green flask on the counter, right of the spin button
    fl = [(0, 1080), (84, 1080), (92, 1072), (24, 944), (24, 886), (30, 882), (30, 874), (0, 874)]
    lathe_at('erl', fl, glass, 640, 0, d=-0.4)
    lathe_at('goo', [(0, 1076), (82, 1076), (88, 1070), (52, 996), (0, 996)], glow_liquid('goo', '#7dff3a', 1.6), 640, 0, d=-0.4)
    bubbles(640, 1072, 1007, 50, 14, -0.4 - 0.62, K.plastic('gb', '#efffc4', rough=0.1, coat=1.0), seed=5)
    point('gooL', P(640, 1020, -1.6), 400, (0.5, 1.0, 0.3), r=0.6)
    # candle on two books, left of the feature button
    box('bookA', (-6, 1050), (78, 1080), -0.45, 0.25, K.plastic('bkA', '#c0392b', rough=0.5, coat=0.3), bevel=0.03)
    box('bookB', (2, 1024), (70, 1051), -0.45, 0.25, K.plastic('bkB', '#2e86de', rough=0.5, coat=0.3), bevel=0.03)
    lathe_at('candle', [(0, 1024), (11, 1024), (11, 973), (8, 970), (0, 970)], K.gummy('wax', '#fff4dc', '#ffcf8a', sss=0.8, rough=0.4, coat=0.0), 36, 0, d=-0.1)
    fl2 = [(0, 964)] + [(7 * math.sin(t) * (1 - t / math.pi * 0.2), 964 - 22 * (1 - math.cos(t)) / 2) for t in [i / 16 * math.pi for i in range(1, 16)]] + [(0, 941)]
    lathe_at('flame', fl2, K.glow('flame', '#ffcf2e', 8.0), 36, 0, d=-0.1)
    point('candleL', P(36, 950, -0.5), 90, (1.0, 0.7, 0.35), r=0.2)
    area('lamp', P(150, -260, -6), 1500, 5, (1.0, 0.82, 0.6), P(250, 300, 0.4))
    area('lamp2', P(650, -260, -6), 900, 5, (1.0, 0.85, 0.7), P(560, 300, 0.4))
    area('fill', P(390, 700, -9), 260, 9, (0.7, 0.75, 1.0), P(390, 700, 0.4))
    point('shelfL', P(120, 120, -1.2), 120, (1.0, 0.75, 0.9), r=0.5)
    point('shelfR', P(650, 120, -1.2), 120, (0.8, 0.7, 1.0), r=0.5)


# ---------------------------------------------------------------- books and candle (hidden during free spins)
def decor():
    scene(True)
    bookm = random_tint('book', '#b8322a', '#2e86de')
    def book(a, b, col):
        m = K.plastic('bk' + col, col, rough=0.5, coat=0.3)
        box('book', a, b, -0.45, 0.25, m, bevel=0.03)
        box('pages', (a[0] + 6, a[1] + 4), (b[0] - 2, b[1] - 4), -0.47, 0.2, K.plastic('pg', '#f6ecd6', rough=0.7, coat=0.0))
    book((1156, 652), (1252, 682), '#c0392b')
    book((1166, 626), (1250, 653), '#2e86de')
    book((1160, 602), (1252, 627), '#e1b12c')
    # candle with a glowing flame
    lathe_at('candle', [(0, 603), (11, 603), (11, 552), (8, 549), (0, 549)], K.gummy('wax', '#fff4dc', '#ffcf8a', sss=0.8, rough=0.4, coat=0.0), 1203, 0, d=-0.1)
    lathe_at('wick', [(0, 551), (1.5, 551), (1.5, 541), (0, 541)], K.plastic('wick', '#1a1010', rough=0.8), 1203, 0, d=-0.1)
    fl = [(0, 543)] + [(7 * math.sin(t) * (1 - t / math.pi * 0.2), 543 - 22 * (1 - math.cos(t)) / 2) for t in [i / 16 * math.pi for i in range(1, 16)]] + [(0, 520)]
    lathe_at('flame', fl, K.glow('flame', '#ffcf2e', 8.0), 1203, 0, d=-0.1)
    point('candleL', P(1203, 530, -0.5), 90, (1.0, 0.7, 0.35), r=0.2)
    area('key', P(1100, 400, -6), 500, 4, (1.0, 0.9, 0.8), P(1200, 640, 0))


# ---------------------------------------------------------------- Hidden Lab door (two layers: arch + leaf)
DOOR = (1004, 500)          # top-left of the door group in the stage (its local box is 112 x 200)
FRAME_BOX = (1004, 500, 1116, 700)
LEAF_BOX = (1018, 516, 1102, 700)


def arch_pts(x0, x1, ytop, ybot, n=40):
    """Door outline (local px): straight sides, semicircular top. -> Blender (x, z) for candy()."""
    r = (x1 - x0) / 2; cx = (x0 + x1) / 2; cy = ytop + r
    pts = [(x0, ybot), (x0, cy)]
    pts += [(cx - r * math.cos(t), cy - r * math.sin(t)) for t in [i / n * math.pi for i in range(1, n)]]
    pts += [(x1, cy), (x1, ybot)]
    return [((DOOR[0] + x) / 100, -(DOOR[1] + y) / 100) for x, y in pts]


def door_lights():
    area('lamp', P(700, 200, -8), 260, 6, (1.0, 0.85, 0.7), P(1060, 600, 0))
    area('fill', P(1300, 650, -6), 60, 4, (0.75, 0.75, 1.0), P(1060, 600, 0))
    area('front', P(1060, 560, -5), 12, 3, (1, 1, 1), P(1060, 600, 0))


def door(which):
    scene(True)
    door_lights()
    cu = K.plastic('copper', '#d9824a', rough=0.3, metal=0.85, coat=0.4)
    if which == 'frame':
        K.candy('arch', arch_pts(2, 110, 2, 200), cu, depth=0.06, bevel=0.05, loc=(0, 0.05, 0))
        return
    woodp = K.plastic('doorwood', '#3b2268', rough=0.5, coat=0.35)
    K.candy('leaf', arch_pts(14, 98, 16, 200), woodp, depth=0.04, bevel=0.03, loc=(0, -0.05, 0))
    dark = K.plastic('groove', '#2a1650', rough=0.7, coat=0.0)
    for x in (42, 70):
        box('groove', (DOOR[0] + x - 1.5, DOOR[1] + 24), (DOOR[0] + x + 1.5, DOOR[1] + 199), -0.13, -0.09, dark)
    for y in (104, 168):
        box('band', (DOOR[0] + 14, DOOR[1] + y), (DOOR[0] + 98, DOOR[1] + y + 9), -0.16, -0.05, cu, bevel=0.012)
        for x in (22, 90):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.025, location=P(DOOR[0] + x, DOOR[1] + y + 4.5, -0.17), segments=16, ring_count=8)
            bpy.context.active_object.data.materials.append(cu)
    # porthole: copper ring and a glowing purple window
    ring = [P(DOOR[0] + 56 + 15 * math.cos(2 * math.pi * i / 48), DOOR[1] + 66 + 15 * math.sin(2 * math.pi * i / 48), -0.15) for i in range(48)]
    cuv = bpy.data.curves.new('ring', 'CURVE'); cuv.dimensions = '3D'
    sp = cuv.splines.new('POLY'); sp.points.add(len(ring) - 1)
    for p, v in zip(sp.points, ring):
        p.co = (v.x, v.y, v.z, 1)
    sp.use_cyclic_u = True; cuv.bevel_depth = 0.035; cuv.bevel_resolution = 4
    ro = bpy.data.objects.new('ring', cuv); bpy.context.scene.collection.objects.link(ro); ro.data.materials.append(cu)
    win = K.glow('win', '#b56bff', 0.9)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.13, depth=0.02, location=P(DOOR[0] + 56, DOOR[1] + 66, -0.11), rotation=(math.radians(90), 0, 0), vertices=48)
    bpy.context.active_object.data.materials.append(win)
    # blank sign plate (the game writes the localized sign text on top) and the lock plate
    box('sign', (DOOR[0] + 18, DOOR[1] + 122), (DOOR[0] + 94, DOOR[1] + 142), -0.16, -0.06, K.plastic('signw', '#7a4a2c', rough=0.45, coat=0.4), bevel=0.02)
    box('lock', (DOOR[0] + 47, DOOR[1] + 146), (DOOR[0] + 65, DOOR[1] + 164), -0.16, -0.06, K.plastic('lockg', '#e1b12c', rough=0.25, metal=0.6, coat=0.6), bevel=0.02)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.025, depth=0.02, location=P(DOOR[0] + 56, DOOR[1] + 153, -0.165), rotation=(math.radians(90), 0, 0), vertices=24)
    bpy.context.active_object.data.materials.append(K.plastic('hole', '#1a0c26', rough=0.6))


def crop_box(src, dst, bx):
    """Cut a stage-px rectangle out of a full-stage render (exact, so it lines up with the SVG)."""
    import numpy as np
    im = bpy.data.images.load(src); w, h = im.size
    a = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4)
    x0, y0, x1, y1 = [int(v * SCALE) for v in bx]
    c = a[h - y1:h - y0, x0:x1]
    out = bpy.data.images.new('c', x1 - x0, y1 - y0, alpha=True); out.pixels[:] = c.ravel().tolist()
    out.filepath_raw = dst; out.file_format = 'PNG'; out.save()


def vignette(path):
    """Darken the edges and the floor line so the plate melts into the CSS wall around the stage."""
    import numpy as np
    im = bpy.data.images.load(path); w, h = im.size
    a = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4)
    yy, xx = np.mgrid[0:h, 0:w]
    nx, ny = (xx / w - 0.5) * 2, (yy / h - 0.5) * 2
    v = 1 - 0.55 * np.clip((nx ** 2 * 0.8 + ny ** 2 * 0.6) - 0.15, 0, 1)
    a[..., :3] *= v[..., None]
    im.pixels[:] = a.ravel().tolist(); im.filepath_raw = path; im.file_format = 'JPEG'; im.save()


for what in WHAT:
    if what in ('door-frame', 'door-leaf'):
        door(what.split('-')[1])
        sc = bpy.context.scene
        sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
        full = os.path.join(OUT, what + '-full.png'); sc.render.filepath = full
        bpy.ops.render.render(write_still=True)
        crop_box(full, os.path.join(OUT, what + '.png'), FRAME_BOX if what == 'door-frame' else LEAF_BOX)
        print('RENDERED', what)
        continue
    {'plate': plate, 'decor': decor, 'portrait': plate_portrait, 'tile': wall_tile}[what]()
    sc = bpy.context.scene
    if what in ('plate', 'portrait', 'tile'):
        sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 88
        path = os.path.join(OUT, {'plate': 'lab-plate.jpg', 'portrait': 'lab-portrait.jpg', 'tile': 'lab-wall-tile.jpg'}[what])
    else:
        sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
        path = os.path.join(OUT, 'lab-decor.png')
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    if what in ('plate', 'portrait'):
        vignette(path)
    print('RENDERED', what, path)
