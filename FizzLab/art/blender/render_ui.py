"""Render UI art pieces (Lab Notes clipboard: board, metal clip, paper) with Blender.
Usage:  blender --background --factory-startup --python render_ui.py -- <outdir> [board clip paper]
Sizes are in the game's design px (1 Blender unit = 100 px); output is 2 px per design px."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
import fizzkit as K

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'out')
WHAT = argv[1:] or ['board', 'clip', 'paper']
os.makedirs(OUT, exist_ok=True)
PX = 2


def rect(w, h, r):
    """Rounded rectangle (design px) centred on 0 -> curve points in Blender units."""
    pts = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    return K.fillet([(x / 100, y / 100) for x, y in pts], r / 100, seg=8)


def front_scene(w, h, margin=14):
    """Straight-on orthographic camera framing a w x h design-px box (+margin for the outline)."""
    sc = K.reset_scene(res=64, samples=64)
    cam = sc.camera
    cam.location = (0, -8, 0); cam.rotation_euler = (math.radians(90), 0, 0)
    W, H = w + 2 * margin, h + 2 * margin
    cam.data.ortho_scale = max(W, H) / 100
    sc.render.resolution_x, sc.render.resolution_y = W * PX, H * PX
    return sc


def node(nt, kind, **inputs):
    n = nt.nodes.new(kind)
    for k, v in inputs.items():
        n.inputs[k].default_value = v
    return n


def wood(name):
    m = K.plastic(name, '#a3683a', rough=0.45, coat=0.45)
    nt = m.node_tree; b = K.bsdf_of(m)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    wave = node(nt, 'ShaderNodeTexWave', Scale=5.0, Distortion=7.0, **{'Detail': 6.0, 'Detail Scale': 2.5})
    wave.wave_type = 'BANDS'; wave.bands_direction = 'X'      # vertical grain
    noise = node(nt, 'ShaderNodeTexNoise', Scale=30.0, Detail=6.0)
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = K.srgb('#8e5530'); ramp.color_ramp.elements[1].color = K.srgb('#b0713f')
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.inputs['Factor'].default_value = 0.0
    nt.links.new(tc.outputs['Object'], wave.inputs['Vector']); nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    nt.links.new(wave.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], mix.inputs['A']); nt.links.new(noise.outputs['Color'], mix.inputs['B'])
    nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    return m


def save_outline(path, px):
    K.outline(path, px=px * PX, fit=False)
    im = bpy.data.images.load(path); w, h = im.size
    a = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4)
    ys, xs = np.nonzero(a[..., 3] > 0.02)
    x0, x1, y0, y1 = max(xs.min() - 2, 0), min(xs.max() + 3, w), max(ys.min() - 2, 0), min(ys.max() + 3, h)
    c = a[y0:y1, x0:x1]
    out = bpy.data.images.new('c', x1 - x0, y1 - y0, alpha=True); out.pixels[:] = c.ravel().tolist()
    out.filepath_raw = path; out.file_format = 'PNG'; out.save()
    print('RENDERED', os.path.basename(path), x1 - x0, y1 - y0)


def board():
    w, h = 226, 352
    front_scene(w, h)
    K.candy('board', rect(w, h, 16), wood('wood'), depth=0.05, bevel=0.035)
    # a few dents and screw heads so it reads as a used lab clipboard
    steel = K.plastic('steel', '#b8bfcc', rough=0.25, metal=1.0, coat=0.2)
    for x, y in ((-96, 160), (96, 160), (-96, -160), (96, -160)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.045, location=(x / 100, -0.1, y / 100), segments=20, ring_count=10)
        o = bpy.context.active_object; o.scale = (1, 0.4, 1); o.data.materials.append(steel)


def clip():
    w, h = 96, 46
    front_scene(w, h, margin=8)
    chrome = K.plastic('chrome', '#eef1f7', rough=0.22, metal=0.6, coat=0.8)
    base = K.candy('base', rect(92, 30, 9), chrome, depth=0.04, bevel=0.035, loc=(0, 0, -0.07))
    # lever: a rounded bar arching over the base
    bar = [(-0.28 + 0.56 * i / 40, 0, 0.04 + 0.07 * math.sin(math.pi * i / 40)) for i in range(41)]
    cu = bpy.data.curves.new('lever', 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(len(bar) - 1)
    for p, (x, y, z) in zip(sp.points, bar):
        p.co = (x, y - 0.08, z, 1)
    cu.bevel_depth = 0.042; cu.bevel_resolution = 6
    try:
        cu.use_fill_caps = True
    except AttributeError:
        pass
    lv = bpy.data.objects.new('lever', cu); bpy.context.scene.collection.objects.link(lv); lv.data.materials.append(chrome)
    ink = K.plastic('ink', '#2a1435', rough=0.5)
    for x in (-0.3, 0.3):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.035, location=(x, -0.12, -0.1), segments=16, ring_count=8)
        o = bpy.context.active_object; o.scale = (1, 0.5, 1); o.data.materials.append(ink)


def paper():
    w, h = 192, 296
    front_scene(w, h, margin=8)
    sc = bpy.context.scene
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0), rotation=(math.radians(90), 0, 0))
    pl = bpy.context.active_object; pl.scale = (w / 100, h / 100, 1)
    bpy.ops.object.transform_apply(scale=True)
    m = bpy.data.materials.new('paper'); m.use_nodes = True
    nt = m.node_tree; b = K.bsdf_of(m)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    # ruled lines every 27 px, starting 30 px below the top edge (same rhythm as the old CSS lines)
    top = h / 200
    off = node(nt, 'ShaderNodeMath'); off.operation = 'SUBTRACT'; off.inputs[0].default_value = top
    nt.links.new(sep.outputs['Y'], off.inputs[1])            # distance from the top edge (units)
    shift = node(nt, 'ShaderNodeMath'); shift.operation = 'SUBTRACT'; shift.inputs[1].default_value = 0.03
    nt.links.new(off.outputs[0], shift.inputs[0])
    div = node(nt, 'ShaderNodeMath'); div.operation = 'DIVIDE'; div.inputs[1].default_value = 0.27
    nt.links.new(shift.outputs[0], div.inputs[0])
    fr = node(nt, 'ShaderNodeMath'); fr.operation = 'FRACT'; nt.links.new(div.outputs[0], fr.inputs[0])
    lt = node(nt, 'ShaderNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = 0.075
    nt.links.new(fr.outputs[0], lt.inputs[0])
    gt = node(nt, 'ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = 0.0
    nt.links.new(shift.outputs[0], gt.inputs[0])
    both = node(nt, 'ShaderNodeMath'); both.operation = 'MULTIPLY'
    nt.links.new(lt.outputs[0], both.inputs[0]); nt.links.new(gt.outputs[0], both.inputs[1])
    noise = node(nt, 'ShaderNodeTexNoise', Scale=90.0, Detail=8.0)
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    fib = nt.nodes.new('ShaderNodeMix'); fib.data_type = 'RGBA'; fib.inputs['Factor'].default_value = 0.06
    fib.inputs['A'].default_value = K.srgb('#fffaf0'); nt.links.new(noise.outputs['Color'], fib.inputs['B'])
    line = nt.nodes.new('ShaderNodeMix'); line.data_type = 'RGBA'
    nt.links.new(both.outputs[0], line.inputs['Factor']); nt.links.new(fib.outputs['Result'], line.inputs['A'])
    line.inputs['B'].default_value = K.srgb('#c9daf2')
    b.inputs['Base Color'].default_value = K.srgb('#2a2a2a')   # paper is mostly lit by its own colour (exact tones)
    nt.links.new(line.outputs['Result'], b.inputs['Emission Color']); K.setin(b, 'Emission Strength', 0.95)
    K.setin(b, 'Roughness', 0.9)
    pl.data.materials.append(m)
    # the bottom-right corner lifts a little and casts a soft shadow
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.object.mode_set(mode='OBJECT')
    sub = pl.modifiers.new('s', 'SUBSURF'); sub.levels = 4; sub.subdivision_type = 'SIMPLE'
    bpy.ops.object.modifier_apply(modifier='s')
    for v in pl.data.vertices:
        dx, dz = v.co.x - w / 200, v.co.z + h / 200
        d = math.hypot(dx, dz)
        if d < 0.45:
            v.co.y -= (0.45 - d) ** 2 * 0.6


# ---------------------------------------------------------------- the Fizz Rail (top bar): brass housing, gauge, glass, plaque
def brass(name='brass'):
    m = K.plastic(name, '#e2a94c', rough=0.28, metal=0.8, coat=0.4)
    K.setin(K.bsdf_of(m), 'Emission Color', K.srgb('#b06a1a')); K.setin(K.bsdf_of(m), 'Emission Strength', 0.12)
    return m


def ring_rect(name, x0, y0, x1, y1, r, tube, mat, w, h, d=-0.06):
    """A rounded tube following a rounded rectangle given in the piece's own px (top-left origin)."""
    pts = rect(x1 - x0, y1 - y0, r)
    cx, cy = (x0 + x1) / 2 - w / 2, h / 2 - (y0 + y1) / 2
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, (x, z) in zip(sp.points, pts):
        p.co = (x + cx / 100, d, z + cy / 100, 1)
    sp.use_cyclic_u = True; cu.bevel_depth = tube / 100; cu.bevel_resolution = 6
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o); o.data.materials.append(mat)
    return o


def rail():
    w, h = 690, 82
    front_scene(w, h, margin=8)
    b = brass()
    # shape + 6 px bevel + 4 px ink on each side = exactly the 690 x 82 rail box
    K.candy('bar', rect(w - 20, h - 20, 16), b, depth=0.06, bevel=0.06)
    # raised lips around the glass channel and the plaque (outer px of the rail box)
    ring_rect('lipG', 89, 18, 591, 64, 23, 3.2, b, w, h, d=-0.13)
    ring_rect('lipC', 599, 14, 677, 68, 16, 2.8, b, w, h, d=-0.13)
    # a darker recess behind the glass so the tube reads as set into the brass
    K.candy('recess', [(x + (340 - w / 2) / 100, z - (41 - h / 2) / 100) for x, z in rect(498, 42, 21)],
            K.plastic('recess', '#2a1a10', rough=0.6), depth=0.01, bevel=0.01, loc=(0, -0.1, 0))


def gauge():
    w = h = 96
    front_scene(w, h, margin=6)
    b = brass('gbrass')
    bpy.ops.mesh.primitive_torus_add(major_radius=0.36, minor_radius=0.07, major_segments=96, minor_segments=24,
                                     location=(0, -0.05, 0), rotation=(math.radians(90), 0, 0))
    t = bpy.context.active_object; t.data.materials.append(b)
    for p in t.data.polygons: p.use_smooth = True
    bpy.ops.mesh.primitive_cylinder_add(radius=0.42, depth=0.06, vertices=96, location=(0, 0.02, 0), rotation=(math.radians(90), 0, 0))
    bpy.context.active_object.data.materials.append(b)
    face = K.plastic('face', '#2c1f4d', rough=0.12, coat=1.0)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.3, location=(0, 0.02, 0), segments=64, ring_count=32)
    f = bpy.context.active_object; f.scale = (1, 0.25, 1); f.data.materials.append(face)
    for p in f.data.polygons: p.use_smooth = True
    steel = K.plastic('rivet', '#ffe7a8', rough=0.25, metal=0.8, coat=0.4)
    for a in range(8):
        ang = a / 8 * 2 * math.pi + math.pi / 8
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.022, location=(0.36 * math.cos(ang), -0.12, 0.36 * math.sin(ang)), segments=12, ring_count=6)
        bpy.context.active_object.data.materials.append(steel)


def glasstube():
    w, h = 502, 38     # inside the 4 px ink border of #glass (510 x 46)
    front_scene(w, h, margin=2)
    # a 4 px core with a 17 px bevel makes a round glass pill exactly 502 x 38
    K.candy('tube', rect(w - 34, h - 34, 1), K.glass('tubeglass', '#e8f0ff', edge=0.3, clear=0.0), depth=0.02, bevel=0.17, res=8)


def cap():
    w, h = 78, 54
    front_scene(w, h, margin=4)
    K.candy('plaque', rect(w - 12, h - 12, 12), K.plastic('plaque', '#3a2b5e', rough=0.3, coat=0.8), depth=0.03, bevel=0.03)


# ---------------------------------------------------------------- the slot frame (lab apparatus), win plank, multiplier badge
FW, FH, FM = 660, 565, 20      # #frame outer box (design px) and the overhang rendered around it


def floc(x, y, d=0.0):
    """#frame-local px (top-left origin) -> Blender location (front camera centred on the box)."""
    return (x - FW / 2) / 100, d, (FH / 2 - y) / 100


def frame_tube(name, x, y0, y1, r, col):
    """Glass tube with glowing liquid standing in a side of the frame, held by brass clamps."""
    glass_m = K.glass(name + 'g', '#eef6ff', edge=0.3, clear=0.05)
    liq = K.gummy(name + 'l', col, col, sss=0.4, rough=0.08, coat=0.0)
    K.setin(K.bsdf_of(liq), 'Emission Color', K.srgb(col)); K.setin(K.bsdf_of(liq), 'Emission Strength', 1.6)
    for nm, rad, mat, d in ((name + 'G', r, glass_m, -0.12), (name + 'L', r * 0.62, liq, -0.12)):
        bpy.ops.mesh.primitive_cylinder_add(radius=rad / 100, depth=(y1 - y0) / 100, vertices=32, location=floc(x, (y0 + y1) / 2, d))
        o = bpy.context.active_object; o.name = nm; o.data.materials.append(mat)
        for p in o.data.polygons: p.use_smooth = True
    # rounded glass ends
    for y in (y0, y1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r / 100, location=floc(x, y, -0.12), segments=24, ring_count=12)
        bpy.context.active_object.data.materials.append(glass_m)
    b = brass('clampb')
    for y in (y0 + 12, (y0 + y1) / 2, y1 - 12):
        bpy.ops.mesh.primitive_torus_add(major_radius=(r + 1.5) / 100, minor_radius=0.022, major_segments=32, minor_segments=10,
                                         location=floc(x, y, -0.12))
        bpy.context.active_object.data.materials.append(b)


def boss(x, y, r=13):
    """Corner boss: a brass disc with a slotted screw."""
    b = brass('bossb')
    bpy.ops.mesh.primitive_cylinder_add(radius=r / 100, depth=0.05, vertices=48, location=floc(x, y, -0.14), rotation=(math.radians(90), 0, 0))
    o = bpy.context.active_object; o.data.materials.append(b)
    bv = o.modifiers.new('b', 'BEVEL'); bv.width = 0.012; bv.segments = 3
    bpy.ops.mesh.primitive_uv_sphere_add(radius=(r - 4) / 100, location=floc(x, y, -0.16), segments=32, ring_count=16)
    s = bpy.context.active_object; s.scale = (1, 0.35, 1); s.data.materials.append(K.plastic('screw', '#f3d48a', rough=0.2, metal=0.9, coat=0.5))
    bpy.ops.mesh.primitive_cube_add(size=1, location=floc(x, y, -0.19))
    slot = bpy.context.active_object; slot.scale = ((r - 5) * 1.6 / 100, 0.01, 0.012); slot.rotation_euler = (0, math.radians(35), 0)
    slot.data.materials.append(K.plastic('slot', '#3a2410', rough=0.6))


def slot_frame():
    front_scene(FW, FH, margin=FM)
    # a big flat piece: push the studio lights back (and up their power) so the brass is lit evenly, no hot glare
    for o in bpy.context.scene.objects:
        if o.type == 'LIGHT':
            o.location *= 3.0; o.data.energy *= 7.0
    b = brass('fbrass')
    # body: reaches 12 px past the frame box on every side (shape + 6 px bevel + 4 px ink)
    K.candy('body', rect(FW + 24 - 20, FH + 24 - 20, 22), b, depth=0.08, bevel=0.06)
    # an engraved bead just inside the edge, a dark channel and a gold lip around the grid opening (30,40)-(638,548)
    cu = K.plastic('fcopper', '#b8682e', rough=0.3, metal=0.85, coat=0.4)
    ring_rect('bead', -2, -2, 662, 567, 26, 2.6, cu, FW, FH, d=-0.15)
    ring_rect('lip', 26, 36, 642, 552, 16, 4.2, K.plastic('flip', '#ffd76a', rough=0.18, metal=0.8, coat=0.8), FW, FH, d=-0.16)
    # raised mount behind the win plank (the plank covers its middle)
    K.candy('mount', [(x + (330 - FW / 2) / 100, z + (FH / 2 - 8) / 100) for x, z in rect(372, 40, 14)], b, depth=0.04, bevel=0.04, loc=(0, -0.12, 0))
    for x in (160, 500):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.06, location=floc(x, 8, -0.2), segments=24, ring_count=12)
        o = bpy.context.active_object; o.scale = (1, 0.45, 1); o.data.materials.append(K.plastic('fbolt', '#f3d48a', rough=0.2, metal=0.9, coat=0.5))
    for x, y in ((8, 8), (652, 8), (8, 557), (652, 557)):
        boss(x, y, r=15)
    frame_tube('tl', 8, 74, 516, 11, '#7dff3a')
    frame_tube('tr', 652, 74, 516, 9.5, '#ff5fa8')


def plank():
    w, h = 290, 58
    front_scene(w, h, margin=6)
    K.candy('pframe', rect(w - 20, h - 20, 8), brass('pbrass'), depth=0.04, bevel=0.06)
    K.candy('pglass', rect(w - 32, h - 30, 6), K.plastic('pdark', '#2a1d4c', rough=0.12, coat=1.0), depth=0.01, bevel=0.03, loc=(0, -0.08, 0))


def badge(col):
    w = h = 120
    front_scene(w, h, margin=4)
    b = brass('bbrass')
    bpy.ops.mesh.primitive_torus_add(major_radius=0.48, minor_radius=0.075, major_segments=96, minor_segments=24, location=(0, -0.05, 0), rotation=(math.radians(90), 0, 0))
    t = bpy.context.active_object; t.data.materials.append(b)
    for p in t.data.polygons: p.use_smooth = True
    liq = K.gummy('bliq', col, col, sss=0.4, rough=0.06, coat=1.0)
    K.setin(K.bsdf_of(liq), 'Emission Color', K.srgb(col)); K.setin(K.bsdf_of(liq), 'Emission Strength', 0.9)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.44, location=(0, 0.02, 0), segments=64, ring_count=32)
    d = bpy.context.active_object; d.scale = (1, 0.32, 1); d.data.materials.append(liq)
    for p in d.data.polygons: p.use_smooth = True
    for a in range(10):
        ang = a / 10 * 2 * math.pi
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.025, location=(0.48 * math.cos(ang), -0.13, 0.48 * math.sin(ang)), segments=12, ring_count=6)
        bpy.context.active_object.data.materials.append(K.plastic('brv', '#ffe7a8', rough=0.25, metal=0.8, coat=0.4))


# ---------------------------------------------------------------- overlay screens: intro jars, shelf, tags, medal, bonus flask
def box_scene(w, h, top=0, margin=8):
    """Front camera on a w x h design-px box whose top-left is (0, top); returns px -> Blender mapping."""
    front_scene(w, h - top, margin=margin)
    cy = (top + h) / 2

    def at(x, y, d=0.0):
        return ((x - w / 2) / 100, d, (cy - y) / 100)
    return at


def lathe_front(name, prof, mat, at_xy, keep='front', steps=96):
    """Revolve (radius_px, y_px) around a vertical axis at at_xy=(x_px, ...) and keep only the half facing
    the camera (front) or the far half (back)."""
    import bmesh as _bm
    bm = _bm.new(); rings = []
    for k in range(steps):
        a = k / steps * 2 * math.pi
        rings.append([bm.verts.new((r / 100 * math.cos(a), r / 100 * math.sin(a), -y / 100)) for r, y in prof])
    for k in range(steps):
        r0, r1 = rings[k], rings[(k + 1) % steps]
        for i in range(len(prof) - 1):
            bm.faces.new((r0[i], r1[i], r1[i + 1], r0[i + 1]))
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    if keep == 'front':
        _bm.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, 0), plane_no=(0, 1, 0), clear_outer=True)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.location = at_xy; o.data.materials.append(mat)
    return o


def jar_front(gold=False):
    """Glass specimen jar, front half only (the CSS liquid and symbol show through), with a screw lid."""
    w, h = 190, 200
    at = box_scene(w, h, top=0, margin=8)
    glassm = K.glass('jarglass', '#eef6ff', edge=0.28, clear=0.0)
    # profile: radius px vs y px from the jar top (0); glass from y 20 down to 200, 91 px wide radius
    prof = [(0, 200), (51, 200)] + [(51 + 40 * math.sin(t), 160 + 40 * math.cos(t)) for t in [i / 10 * math.pi / 2 for i in range(1, 11)]]
    prof += [(91, 52)] + [(91 - 21 * (1 - math.cos(t)), 52 - 30 * math.sin(t)) for t in [i / 8 * math.pi / 2 for i in range(1, 9)]]
    prof += [(70, 20)]
    lathe_front('jar', prof, glassm, at(95, 0, 0.0))
    # thick glass base: a darker rim at the bottom
    lathe_front('base', [(0, 199), (52, 199), (60, 192), (0, 192)], K.glass('jarbase', '#cfe3ff', edge=0.5, clear=0.25), at(95, 0, 0.0))
    # lid: ribbed screw cap
    lid = K.plastic('lid', '#ffd66b' if gold else '#d9dee8', rough=0.22, metal=0.85, coat=0.6)
    lathe_front('lid', [(0, 0), (66, 0), (72, 4), (72, 22), (68, 26), (0, 26)], lid, at(95, 0, -0.01))
    for i in range(-4, 5):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.012, depth=0.18, vertices=8, location=at(95 + i * 15, 13, -math.sqrt(max(0.72 ** 2 - (i * 0.15) ** 2, 0)) - 0.005))
        o = bpy.context.active_object; o.data.materials.append(K.plastic('rib', '#9aa3b4' if not gold else '#b98a35', rough=0.4, metal=0.7))


def shelf_plank():
    w, h = 1200, 26
    box_scene(w, h, margin=4)
    m = wood('shelfwood')
    K.candy('plank', rect(w - 14, h - 14, 6), m, depth=0.12, bevel=0.035)


def tag_paper(purple=False):
    w, h = 236, 150
    box_scene(w, h, margin=6)
    col = '#e9d6ff' if purple else '#fff4dc'
    m = K.plastic('tagp', col, rough=0.85, coat=0.0)
    K.setin(K.bsdf_of(m), 'Emission Color', K.srgb(col)); K.setin(K.bsdf_of(m), 'Emission Strength', 0.55)
    K.candy('tag', rect(w - 14, h - 14, 12), m, depth=0.01, bevel=0.025)


def medal_bezel():
    w = h = 390
    at = box_scene(w, h, margin=10)
    b = brass('mbrass')
    # flat annulus 165..195 px with a rounded brass torus on it, rivets around
    bpy.ops.mesh.primitive_torus_add(major_radius=1.8, minor_radius=0.16, major_segments=128, minor_segments=32, location=at(195, 195, -0.05), rotation=(math.radians(90), 0, 0))
    t = bpy.context.active_object; t.data.materials.append(b)
    for p in t.data.polygons: p.use_smooth = True
    bpy.ops.mesh.primitive_torus_add(major_radius=1.67, minor_radius=0.035, major_segments=128, minor_segments=12, location=at(195, 195, -0.12), rotation=(math.radians(90), 0, 0))
    bpy.context.active_object.data.materials.append(K.plastic('mlip', '#ffd76a', rough=0.18, metal=0.85, coat=0.8))
    rv = K.plastic('mrv', '#fff0c0', rough=0.22, metal=0.85, coat=0.5)
    for i in range(12):
        a = i / 12 * 2 * math.pi
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=at(195 + 180 * math.cos(a), 195 + 180 * math.sin(a), -0.2), segments=20, ring_count=10)
        o = bpy.context.active_object; o.scale = (1, 0.45, 1); o.data.materials.append(rv)


def medal_glass():
    w = h = 330
    at = box_scene(w, h, margin=4)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.65, location=at(165, 165, 0.6), segments=96, ring_count=48)
    g = bpy.context.active_object; g.scale = (1, 0.42, 1); g.data.materials.append(K.glass('dome', '#ffffff', edge=0.18, clear=0.0))
    for p in g.data.polygons: p.use_smooth = True


def flask_glass():
    """Round-bottom flask for the bonus start screen: glass front, neck and cork (250 px bulb, neck above)."""
    w, h, top = 250, 250, -52
    at = box_scene(w, h, top=top, margin=6)
    glassm = K.glass('fglass', '#eef6ff', edge=0.25, clear=0.0)
    R = 122
    a = math.asin(30 / R)
    # from the bottom centre (t = 0) round the bulb up to where it meets the 30 px neck
    prof = [(R * math.sin(t), 125 + R * math.cos(t)) for t in [i / 48 * (math.pi - a) for i in range(49)]]
    prof += [(30, -30), (36, -36)]
    lathe_front('flask', prof, glassm, at(125, 0, 0.0))
    cork = K.plastic('fcork', '#c98a52', rough=0.7, coat=0.0)
    lathe_front('cork', [(0, -30), (31, -30), (40, -44), (42, -52), (0, -52)], cork, at(125, 0, -0.02), keep='front')


def coin_strip(out_path, frames=8, size=96):
    """Spinning gold coin: `frames` views from face-on to edge-on and back, side by side in one strip."""
    import numpy as np
    paths = []
    for i in range(frames):
        sc = K.reset_scene(res=size, samples=48)
        gold = K.plastic('cgold', '#ffcf3a', rough=0.2, metal=0.9, coat=0.6)
        K.setin(K.bsdf_of(gold), 'Emission Color', K.srgb('#ffae00')); K.setin(K.bsdf_of(gold), 'Emission Strength', 0.25)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.8, depth=0.14, vertices=64, location=(0, 0, 0), rotation=(math.radians(90), 0, 0))
        c = bpy.context.active_object; c.data.materials.append(gold)
        bv = c.modifiers.new('b', 'BEVEL'); bv.width = 0.05; bv.segments = 4
        rim = K.plastic('crim', '#e09a1e', rough=0.25, metal=0.9, coat=0.4)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.66, minor_radius=0.04, major_segments=64, minor_segments=10, location=(0, -0.07, 0), rotation=(math.radians(90), 0, 0))
        bpy.context.active_object.data.materials.append(rim)
        star = K.candy('star', K.fillet([(x / 100, y / 100) for x, y in
                                          [(math.cos(-math.pi / 2 + k * math.pi / 4) * (40 if k % 2 == 0 else 13),
                                            math.sin(-math.pi / 2 + k * math.pi / 4) * (40 if k % 2 == 0 else 13)) for k in range(8)]], 0.02),
                       rim, depth=0.02, bevel=0.02, loc=(0, -0.08, 0))
        root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
        for o in (c, star) + tuple(o for o in sc.objects if o.name.startswith('Torus')):
            o.parent = root
        root.rotation_euler = (0, 0, math.radians(i / frames * 180))
        sc.camera.location = (0, -8, 0); sc.camera.rotation_euler = (math.radians(90), 0, 0); sc.camera.data.ortho_scale = 2.0
        p = os.path.join(OUT, f'_coin{i}.png'); K.render(p); K.outline(p, px=4, fit=False); paths.append(p)
    strip = np.zeros((size, size * frames, 4), dtype=np.float32)
    for i, p in enumerate(paths):
        im = bpy.data.images.load(p); a = np.array(im.pixels[:], dtype=np.float32).reshape(size, size, 4)
        strip[:, i * size:(i + 1) * size] = a; bpy.data.images.remove(im); os.remove(p)
    o = bpy.data.images.new('strip', size * frames, size, alpha=True); o.pixels[:] = strip.ravel().tolist()
    o.filepath_raw = out_path; o.file_format = 'PNG'; o.save()


SCREENS = {'jar': (jar_front, 'jar-front'), 'jar-gold': (lambda: jar_front(True), 'jar-front-gold'),
           'shelf': (shelf_plank, 'intro-shelf'), 'tag': (tag_paper, 'tag-paper'), 'tag-purple': (lambda: tag_paper(True), 'tag-paper-purple'),
           'medal': (medal_bezel, 'medal-bezel'), 'medal-glass': (medal_glass, 'medal-glass'), 'flask': (flask_glass, 'flask-glass')}

PIECES = {'board': (board, 'notes-board', 3),
          'frame': (slot_frame, 'slot-frame', 4), 'plank': (plank, 'plank', 3),
          'badge-gold': (lambda: badge('#ffb21a'), 'badge-gold', 3), 'badge-pink': (lambda: badge('#ff4f9e'), 'badge-pink', 3),
          'badge-purple': (lambda: badge('#a35cff'), 'badge-purple', 3), 'clip': (clip, 'notes-clip', 3), 'paper': (paper, 'notes-paper', 2),
          'rail': (rail, 'rail-bar', 4), 'gauge': (gauge, 'rail-gauge', 4), 'glass': (glasstube, 'rail-glass', 0),
          'cap': (cap, 'rail-cap', 3)}
if 'coins' in WHAT:
    coin_strip(os.path.join(OUT, 'coin-strip.png'))
    print('RENDERED coin-strip')
    WHAT = [w for w in WHAT if w != 'coins']
INK = {'jar': 3, 'jar-gold': 3, 'shelf': 2, 'tag': 3, 'tag-purple': 3, 'medal': 4, 'medal-glass': 0, 'flask': 4}
for what in WHAT:
    if what in SCREENS:
        # exact boxes (no crop): CSS places each image on its element
        fn, name = SCREENS[what]
        fn()
        path = os.path.join(OUT, name + '.png')
        K.render(path)
        if INK[what]:
            K.outline(path, px=INK[what] * PX, fit=False)
        print('RENDERED', name)
        continue
    fn, name, ink = PIECES[what]
    fn()
    path = os.path.join(OUT, name + '.png')
    K.render(path)
    if what == 'frame':
        # no crop: the image covers the frame box plus a fixed FM px overhang, so CSS can place it exactly
        K.outline(path, px=ink * PX, fit=False)
        print('RENDERED', name, 'box', FW + 2 * FM, FH + 2 * FM)
    elif ink:
        save_outline(path, ink)
    else:
        print('RENDERED', name)
