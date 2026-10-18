"""Render the FIZZ / LAB logo words as 3D gummy letters (Lilita One, the game's display font).
Usage:  blender --background --factory-startup --python render_logo.py -- <outdir>"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
import fizzkit as K

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'out')
os.makedirs(OUT, exist_ok=True)
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'game', 'assets', 'fonts', 'lilita-one-400-latin.woff2')

# the same three-stop gradients as the CSS logo (.lw.a / .lw.b)
WORDS = {
    'fizz': ('FIZZ', ['#f6ff9a', '#9dff46', '#26a843']),
    'lab': ('LAB', ['#ffd0ec', '#ff5fa8', '#a01b6a']),
}


def gradient_gummy(name, stops, zmin, zmax):
    m = K.gummy(name, stops[1], stops[2], sss=0.25, rough=0.12, coat=1.0)
    nt = m.node_tree; b = K.bsdf_of(m)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    mr = nt.nodes.new('ShaderNodeMapRange'); ramp = nt.nodes.new('ShaderNodeValToRGB')
    mr.inputs['From Min'].default_value = zmin; mr.inputs['From Max'].default_value = zmax
    els = ramp.color_ramp.elements
    els[0].position = 0.05; els[0].color = K.srgb(stops[2])
    els[1].position = 0.95; els[1].color = K.srgb(stops[0])
    mid = els.new(0.55); mid.color = K.srgb(stops[1])
    nt.links.new(tc.outputs['Object'], sep.inputs[0]); nt.links.new(sep.outputs['Y'], mr.inputs['Value'])   # text height runs along local Y
    nt.links.new(mr.outputs['Result'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    return m


for key, (text, stops) in WORDS.items():
    sc = K.reset_scene(res=512, samples=96)
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = text
    cu.font = bpy.data.fonts.load(os.path.abspath(FONT))
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.size = 1.0
    cu.extrude = 0.09; cu.bevel_depth = 0.035; cu.bevel_resolution = 5; cu.space_character = 1.03
    o = bpy.data.objects.new('t', cu); sc.collection.objects.link(o)
    o.rotation_euler = (math.radians(90), 0, 0)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.view_layer.objects.active
    for p in o.data.polygons:
        p.use_smooth = True
    zs = [v.co.y for v in o.data.vertices]      # text height is local Y before the 90 degree turn
    o.data.materials.append(gradient_gummy(key, stops, min(zs), max(zs)))
    # frame the word: wide orthographic shot, a little from above like the symbols
    bb = [o.matrix_world @ v.co for v in o.data.vertices]
    w = max(v.x for v in bb) - min(v.x for v in bb); h = max(v.z for v in bb) - min(v.z for v in bb)
    sc.camera.data.ortho_scale = max(w, h) * 1.25
    sc.render.resolution_x = 1024; sc.render.resolution_y = int(1024 * min(1.0, (h * 1.25 + 0.2) / (w * 1.25)))
    path = os.path.join(OUT, key + '.png')
    K.render(path)
    K.outline(path, px=22, fit=False)
    # crop to the word
    im = bpy.data.images.load(path); W, H = im.size
    a = np.array(im.pixels[:], dtype=np.float32).reshape(H, W, 4)
    ys, xs = np.nonzero(a[..., 3] > 0.02)
    x0, x1, y0, y1 = max(xs.min() - 4, 0), min(xs.max() + 5, W), max(ys.min() - 4, 0), min(ys.max() + 5, H)
    c = a[y0:y1, x0:x1]
    out = bpy.data.images.new('c', x1 - x0, y1 - y0, alpha=True); out.pixels[:] = c.ravel().tolist()
    out.filepath_raw = path; out.file_format = 'PNG'; out.save()
    print('RENDERED', key, x1 - x0, y1 - y0)
