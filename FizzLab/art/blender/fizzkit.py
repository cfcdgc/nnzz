"""Fizz Lab symbol renderer: shared helpers (scene, lights, gummy materials, shapes, outline).
Runs inside Blender (background):  blender --background --factory-startup --python render_symbols.py -- <ids>
Everything is modelled from code; no AI-generated or downloaded models."""
import bpy, bmesh, math
import numpy as np
from mathutils import Vector

INK = (0x2a / 255, 0x14 / 255, 0x35 / 255)


def srgb(h):
    """'#rrggbb' -> linear RGBA (Blender colour sockets are linear)."""
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*lin, 1.0)


# ---------------------------------------------------------------- scene
def reset_scene(res=360, samples=64):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    try:
        sc.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        pass
    sc.render.resolution_x = sc.render.resolution_y = res
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    try:
        sc.view_settings.view_transform = 'Standard'
        sc.view_settings.look = 'None'
    except TypeError:
        pass
    ee = sc.eevee
    for k, v in (('taa_render_samples', samples), ('use_raytracing', True), ('use_shadows', True),
                 ('use_gtao', True), ('ray_tracing_method', 'SCREEN')):
        try:
            setattr(ee, k, v)
        except (AttributeError, TypeError):
            pass
    # world: soft studio light so glossy candy has something to reflect
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    nt = w.node_tree; bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
    grad = nt.nodes.new('ShaderNodeTexGradient'); grad.gradient_type = 'SPHERICAL'
    coord = nt.nodes.new('ShaderNodeTexCoord'); ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (0.05, 0.04, 0.08, 1); ramp.color_ramp.elements[1].color = (1.0, 0.95, 1.0, 1)
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -0.2; mr.inputs['From Max'].default_value = 1.0
    nt.links.new(coord.outputs['Generated'], sep.inputs[0])
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.55
    # camera: orthographic, slightly from above so the candy shows its thickness
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam)
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.45
    cam.location = (0, -8, 1.4); cam.rotation_euler = (math.radians(80), 0, 0)
    sc.camera = cam
    light('key', (-3.2, -4.5, 4.5), 900, 3.0, (1.0, 0.97, 0.92))
    light('fill', (4.0, -4.0, 0.5), 260, 4.0, (0.85, 0.9, 1.0))
    light('rim', (2.5, 4.0, 3.5), 700, 2.0, (1.0, 0.9, 1.0))
    light('top', (0, -1.0, 6.0), 180, 5.0, (1, 1, 1))
    return sc


def light(name, loc, power, size, col):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = power; d.size = size; d.color = col
    o = bpy.data.objects.new(name, d); bpy.context.scene.collection.objects.link(o)
    o.location = loc
    look_at(o, (0, 0, 0))
    return o


def look_at(o, target):
    d = Vector(target) - o.location
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


# ---------------------------------------------------------------- materials
def bsdf_of(mat):
    return next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')


def setin(node, name, value):
    if name in node.inputs:
        node.inputs[name].default_value = value


def gummy(name, base, deep=None, sss=0.75, rough=0.16, coat=0.7):
    """Translucent jelly candy: subsurface scattering, glossy coat. Colour gets darker inside (deep)."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = bsdf_of(m)
    setin(b, 'Base Color', srgb(base))
    setin(b, 'Subsurface Weight', sss)
    sr = srgb(deep or base)
    setin(b, 'Subsurface Radius', (0.6 + sr[0], 0.3 + sr[1], 0.2 + sr[2]))
    setin(b, 'Subsurface Scale', 0.12)
    setin(b, 'Roughness', rough)
    setin(b, 'Coat Weight', coat)
    setin(b, 'Coat Roughness', 0.04)
    setin(b, 'Specular IOR Level', 0.6)
    return m


def plastic(name, base, rough=0.3, metal=0.0, coat=0.3):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = bsdf_of(m)
    setin(b, 'Base Color', srgb(base)); setin(b, 'Roughness', rough); setin(b, 'Metallic', metal)
    setin(b, 'Coat Weight', coat); setin(b, 'Coat Roughness', 0.05)
    return m


def glass(name, tint='#e8f6ff', edge=0.22, clear=0.02):
    """Clear glass that reads well on a slot board: see-through in the middle, glossy and tinted at the
    edges (Fresnel). Real refraction against a transparent background renders as flat white."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != 'OUTPUT_MATERIAL':
            nt.nodes.remove(n)
    outn = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs['Color'].default_value = srgb(tint)
    gl = nt.nodes.new('ShaderNodeBsdfPrincipled')
    setin(gl, 'Base Color', srgb(tint)); setin(gl, 'Roughness', 0.04); setin(gl, 'Coat Weight', 1.0)
    setin(gl, 'Specular IOR Level', 1.0)
    lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = edge
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = clear; mr.inputs['To Max'].default_value = 0.85
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lw.outputs['Fresnel'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], mix.inputs['Fac'])
    nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(gl.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], outn.inputs['Surface'])
    for k, v in (('surface_render_method', 'BLENDED'), ('use_backface_culling', False), ('show_transparent_back', False)):
        try:
            setattr(m, k, v)
        except (AttributeError, TypeError):
            pass
    return m


def glow(name, col, strength=4.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = bsdf_of(m)
    setin(b, 'Base Color', srgb(col)); setin(b, 'Emission Color', srgb(col)); setin(b, 'Emission Strength', strength)
    return m


# ---------------------------------------------------------------- 2D shapes -> puffy candy
def svgpts(pts):
    """SVG 0..100 coordinates (y down) -> scene units, centred, 2 units wide."""
    return [((x - 50) / 50, (50 - y) / 50) for x, y in pts]


def fillet(pts, r, seg=6):
    """Round every corner of a closed polygon with radius r (in-plane softness of a gummy)."""
    out = []
    n = len(pts)
    for i in range(n):
        p0, p1, p2 = Vector((*pts[i - 1], 0)), Vector((*pts[i], 0)), Vector((*pts[(i + 1) % n], 0))
        a, b = (p0 - p1), (p2 - p1)
        la, lb = a.length, b.length
        if la < 1e-6 or lb < 1e-6:
            continue
        a.normalize(); b.normalize()
        ang = a.angle(b)
        if ang > math.pi - 1e-3:
            out.append(tuple(p1[:2])); continue
        t = min(r / math.tan(ang / 2), la * 0.45, lb * 0.45)
        s, e = p1 + a * t, p1 + b * t
        for k in range(seg + 1):
            u = k / seg
            q = (1 - u) ** 2 * s + 2 * (1 - u) * u * p1 + u ** 2 * e   # quadratic bezier through the corner
            out.append((q.x, q.y))
    return out


def candy(name, pts, mat, depth=0.16, bevel=0.13, loc=(0, 0, 0), res=5):
    """Extruded, heavily bevelled curve: a soft pillow-shaped gummy."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, (x, y) in zip(sp.points, pts):
        p.co = (x, y, 0, 1)
    sp.use_cyclic_u = True
    cu.extrude = depth; cu.bevel_depth = bevel; cu.bevel_resolution = res
    try:
        cu.use_fill_caps = True
    except AttributeError:
        pass
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = (math.radians(90), 0, 0)   # stand the shape up, facing the camera (-Y)
    o.location = loc
    o.data.materials.append(mat)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.view_layer.objects.active
    for poly in o.data.polygons:
        poly.use_smooth = True
    return o


def sampled(fn, n=96):
    return [fn(i / n * 2 * math.pi) for i in range(n)]


# ---------------------------------------------------------------- render + ink outline
def render(path):
    sc = bpy.context.scene
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def fit_square(a, margin=0.06):
    """Crop to the visible pixels and scale back up, so every symbol fills its cell the same way."""
    h, w = a.shape[:2]
    ys, xs = np.nonzero(a[..., 3] > 0.02)
    if not len(xs):
        return a
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    side = int(max(xs.max() - xs.min(), ys.max() - ys.min()) * (1 + 2 * margin)) + 2
    canvas = np.zeros((side, side, 4), dtype=np.float32)
    x0, y0 = int(round(cx - side / 2)), int(round(cy - side / 2))
    sx0, sy0 = max(x0, 0), max(y0, 0)
    sx1, sy1 = min(x0 + side, w), min(y0 + side, h)
    canvas[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = a[sy0:sy1, sx0:sx1]
    tmp = bpy.data.images.new('fit', side, side, alpha=True, float_buffer=True)
    tmp.pixels[:] = canvas.ravel().tolist()
    tmp.scale(w, h)
    out = np.array(tmp.pixels[:], dtype=np.float32).reshape(h, w, 4)
    bpy.data.images.remove(tmp)
    return out


def outline(path, px=9, shadow=(0, 0), soft=1.2, fit=True):   # the game adds its own drop shadow in CSS
    """Cartoon ink contour around the silhouette (the AsteraWorks look) plus a small drop shadow."""
    img = bpy.data.images.load(path, check_existing=False)
    w, h = img.size
    a = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
    if fit:
        a = fit_square(a)
    al = a[..., 3]
    shape = np.clip(al * 6.0, 0, 1)      # solid silhouette, also behind see-through glass
    mask = np.zeros_like(shape)
    yy, xx = np.mgrid[-px:px + 1, -px:px + 1]
    disk = (xx ** 2 + yy ** 2) <= (px + 0.25) ** 2
    pad = np.pad(shape, px)
    for dy, dx in zip(*np.nonzero(disk)):
        mask = np.maximum(mask, pad[dy:dy + h, dx:dx + w])
    # shadow: the outline mask shifted down (image rows are bottom-up in Blender)
    sh = np.zeros_like(mask)
    sx, sy = shadow
    sh[: h - sy if sy else h, :] = mask[sy:, :] if sy else mask
    ink = np.zeros_like(a); ink[..., 0], ink[..., 1], ink[..., 2] = INK
    ink[..., 3] = np.clip(mask - shape * (1 - al) , 0, 1)   # a ring: glass interiors stay see-through
    shd = np.zeros_like(a); shd[..., 3] = sh * 0.35
    # composite: shadow < ink < render (premultiplied-alpha over)
    def over(top, bot):
        ta = top[..., 3:4]; ba = bot[..., 3:4]
        oa = ta + ba * (1 - ta)
        oc = (top[..., :3] * ta + bot[..., :3] * ba * (1 - ta)) / np.maximum(oa, 1e-6)
        return np.concatenate([oc, oa], axis=-1)
    out = over(a, over(ink, shd))
    img.pixels[:] = out.ravel().tolist()
    img.filepath_raw = path; img.file_format = 'PNG'; img.save()
    bpy.data.images.remove(img)
