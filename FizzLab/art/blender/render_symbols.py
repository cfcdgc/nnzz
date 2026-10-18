"""Render Fizz Lab symbols with Blender (background).
Usage:  blender --background --factory-startup --python render_symbols.py -- <outdir> [ids...]
Each symbol is modelled from code in a function below and written to <outdir>/<id>.png."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector
import fizzkit as K

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'out')
IDS = argv[1:]
os.makedirs(OUT, exist_ok=True)

SYM = {}


def sym(fn):
    SYM[fn.__name__] = fn
    return fn


# ---------------------------------------------------------------- low symbols: puffy gummies
@sym
def L1():   # lightning bolt
    pts = K.svgpts([(60, 5), (20, 57), (45, 57), (36, 94), (82, 39), (56, 39), (68, 5)])
    K.candy('bolt', K.fillet(pts, 0.07), K.gummy('bolt', '#ffd21a', '#ff8a00'))


@sym
def L4():   # heart
    def h(t):
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        return (x / 17.5, y / 17.5 + 0.12)
    # the parametric heart has a cusp at the top and a point at the bottom; round both so the bevel
    # does not fold over itself there
    # (sampled coarsely so the fillet has room for a real radius at those two points)
    pts = K.sampled(h, 28)
    K.candy('heart', K.fillet(pts, 0.16, seg=8), K.gummy('heart', '#ff3d8f', '#c0004f'), bevel=0.14)


# ---------------------------------------------------------------- high symbols: modelled props
def lathe(name, prof, mat, steps=64):
    """Revolve a (radius, height) profile around Z into a mesh."""
    bm = bmesh.new()
    rings = []
    for k in range(steps):
        a = k / steps * 2 * math.pi
        rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in prof])
    for k in range(steps):
        r0, r1 = rings[k], rings[(k + 1) % steps]
        for i in range(len(prof) - 1):
            bm.faces.new((r0[i], r1[i], r1[i + 1], r0[i + 1]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def arc(cx, cz, r, a0, a1, n):
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cz + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


@sym
def H1():   # potion flask: glass bulb, glowing purple potion, cork, bubbles
    R, cz = 0.66, -0.3
    neck = 0.21
    a_top = math.asin(neck / R)          # where the bulb meets the neck
    bulb = [(R * math.sin(t), cz - R * math.cos(t)) for t in [i / 40 * (math.pi - a_top) for i in range(41)]]
    bulb[0] = (0.0, bulb[0][1])
    prof = bulb + [(neck, 0.62), (neck + 0.05, 0.66), (neck + 0.05, 0.72)]
    g = lathe('glass', prof, K.glass('glass'))
    sol = g.modifiers.new('s', 'SOLIDIFY'); sol.thickness = 0.035; sol.offset = -1
    # potion: a slightly smaller ball, cut at the liquid surface
    liq_r = R - 0.045
    lv = 0.02
    lp = [(liq_r * math.sin(t), cz - liq_r * math.cos(t)) for t in [i / 40 * math.pi for i in range(41)]]
    lp = [(r, z) for r, z in lp if z <= lv] + [(math.sqrt(max(liq_r ** 2 - (lv - cz) ** 2, 0)), lv), (0.0, lv)]
    pot = lathe('potion', lp, K.gummy('potion', '#a63cff', '#5a0fb0', sss=0.6, rough=0.1, coat=0.0))
    b = K.bsdf_of(pot.data.materials[0]); K.setin(b, 'Emission Color', K.srgb('#9b30ff')); K.setin(b, 'Emission Strength', 0.9)
    # glow from inside the potion
    pl = bpy.data.lights.new('in', 'POINT'); pl.energy = 60; pl.color = (0.8, 0.4, 1.0); pl.shadow_soft_size = 0.3
    po = bpy.data.objects.new('in', pl); bpy.context.scene.collection.objects.link(po); po.location = (0, 0, cz)
    # cork
    cork = lathe('cork', [(0.0, 0.62), (neck - 0.01, 0.62), (neck + 0.02, 0.92), (neck + 0.03, 0.97), (0.0, 0.98)],
                 K.plastic('cork', '#c98a52', rough=0.7, coat=0.0))
    # bubbles rising in the potion, just in front of it
    bm = K.plastic('bub', '#f6dcff', rough=0.1, coat=1.0)
    for x, z, r in [(-0.22, -0.5, 0.07), (0.18, -0.3, 0.05), (0.02, -0.7, 0.06), (0.3, -0.58, 0.035), (-0.1, -0.18, 0.04)]:
        y = -math.sqrt(max(liq_r ** 2 - x ** 2 - (z - cz) ** 2, 0)) - 0.01
        sphere('bub', r, (x, y, z), bm)
    for o in list(bpy.context.scene.objects):
        if o.type == 'MESH':
            o.location.z += 0.1


def sphere(name, r, loc, mat, scale=(1, 1, 1), seg=48, rot=None):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=seg // 2)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    if rot is not None:
        o.rotation_euler = rot
    o.data.materials.append(mat)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def tube(name, pts3, r, mat, cyclic=True):
    """A rounded tube along a 3D polyline (orbits, veins, rims)."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(len(pts3) - 1)
    for p, (x, y, z) in zip(sp.points, pts3):
        p.co = (x, y, z, 1)
    sp.use_cyclic_u = cyclic
    cu.bevel_depth = r; cu.bevel_resolution = 6
    try:
        cu.use_fill_caps = True
    except AttributeError:
        pass
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def bez(p0, p1, p2, p3, n=16):
    out = []
    for i in range(n + 1):
        t = i / n; u = 1 - t
        out.append((u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0],
                    u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1]))
    return out


def dedupe(pts, eps=1e-4):
    out = []
    for p in pts:
        if not out or (abs(p[0] - out[-1][0]) > eps or abs(p[1] - out[-1][1]) > eps):
            out.append(p)
    if len(out) > 1 and abs(out[0][0] - out[-1][0]) < eps and abs(out[0][1] - out[-1][1]) < eps:
        out.pop()
    return out


def star_pts(cx, cy, R, r, n):
    return [(cx + math.cos(-math.pi / 2 + i * math.pi / n) * (R if i % 2 == 0 else r),
             cy + math.sin(-math.pi / 2 + i * math.pi / n) * (R if i % 2 == 0 else r)) for i in range(2 * n)]


# ---------------------------------------------------------------- more low symbols
@sym
def L2():   # water drop
    a = bez((50, 6), (50, 6), (17, 46), (17, 64))
    b = [(50 - 33 * math.cos(t), 64 + 33 * math.sin(t)) for t in [i / 24 * math.pi for i in range(25)]]
    c = bez((83, 64), (83, 46), (50, 6), (50, 6))
    pts = dedupe(a + b + c)
    pts = K.svgpts(pts)
    # thin the dense samples near the tip so the fillet can round it
    K.candy('drop', K.fillet(pts[::2], 0.06, seg=6), K.gummy('drop', '#3fb4ff', '#0b56d6'), bevel=0.15)


@sym
def L3():   # cut green gem (faceted, not a gummy)
    def hexa(r, y):
        return [(r * math.cos(math.pi / 2 + k * math.pi / 3), y, r * math.sin(math.pi / 2 + k * math.pi / 3)) for k in range(6)]
    bm = bmesh.new()
    rings = [hexa(0.5, -0.36), hexa(0.93, -0.06), hexa(0.93, 0.06), hexa(0.55, 0.3)]
    vs = [[bm.verts.new(p) for p in ring] for ring in rings]
    bm.faces.new(vs[0][::-1])
    for a, b in zip(vs, vs[1:]):
        for k in range(6):
            bm.faces.new((a[k], a[(k + 1) % 6], b[(k + 1) % 6], b[k]))
    bm.faces.new(vs[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('gem'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('gem', me); bpy.context.scene.collection.objects.link(o)
    m = K.gummy('gem', '#3ee86a', '#0a7a34', sss=0.35, rough=0.04, coat=1.0)
    K.setin(K.bsdf_of(m), 'Emission Color', K.srgb('#1fd15a')); K.setin(K.bsdf_of(m), 'Emission Strength', 0.25)
    o.data.materials.append(m)
    bev = o.modifiers.new('b', 'BEVEL'); bev.width = 0.025; bev.segments = 2


@sym
def L5():   # star
    pts = K.svgpts(star_pts(50, 52, 47, 21, 5))
    K.candy('star', K.fillet(pts, 0.1, seg=7), K.gummy('star', '#ff9a1f', '#d84d00'), bevel=0.14)


@sym
def L6():   # crescent moon
    c1, r1 = (50, 50), 44
    c2, r2 = (70, 33), 34
    N = 720
    outer = [(c1[0] + r1 * math.cos(2 * math.pi * i / N), c1[1] + r1 * math.sin(2 * math.pi * i / N)) for i in range(N)]
    keep = [math.dist(p, c2) > r2 for p in outer]
    s = next(i for i in range(N) if keep[i] and not keep[i - 1])
    arc1 = []
    i = s
    while keep[i % N]:
        arc1.append(outer[i % N]); i += 1
    inner = [(c2[0] + r2 * math.cos(2 * math.pi * i / N), c2[1] + r2 * math.sin(2 * math.pi * i / N)) for i in range(N)]
    ink = [math.dist(p, c1) < r1 for p in inner]
    s2 = next(i for i in range(N) if ink[i] and not ink[i - 1])
    arc2 = []
    i = s2
    while ink[i % N]:
        arc2.append(inner[i % N]); i += 1
    if math.dist(arc2[0], arc1[-1]) > math.dist(arc2[-1], arc1[-1]):
        arc2.reverse()
    pts = K.svgpts(arc1[::12] + arc2[::12])
    K.candy('moon', K.fillet(pts, 0.07, seg=7), K.gummy('moon', '#22e0c8', '#078f84'), bevel=0.13)


# ---------------------------------------------------------------- more high symbols
@sym
def H2():   # red toadstool with white spots
    cap = [(0.0, 0.62)] + [(0.95 * math.sin(t), 0.62 * math.cos(t)) for t in [i / 30 * math.pi * 0.52 for i in range(1, 31)]]
    cap += [(0.9, -0.08), (0.78, -0.1), (0.4, -0.04), (0.0, -0.02)]
    lathe('cap', cap, K.gummy('cap', '#ff3b3b', '#b0001a', sss=0.35, rough=0.14, coat=0.9))
    lathe('stem', [(0.0, -0.9), (0.3, -0.9), (0.36, -0.82), (0.33, -0.5), (0.27, -0.1), (0.0, -0.1)],
          K.gummy('stem', '#fff3dc', '#e2c08c', sss=0.5, rough=0.35, coat=0.2))
    spot = K.plastic('spot', '#fffaf0', rough=0.25, coat=0.6)
    for th, ph, r in [(-0.55, 0.55, 0.15), (0.1, 0.35, 0.13), (0.62, 0.62, 0.16), (-0.15, 0.95, 0.1), (0.35, 1.05, 0.09),
                      (-0.85, 0.95, 0.08), (0.88, 1.05, 0.07)]:
        # point on the dome ellipsoid (a=0.95, c=0.62), front-facing
        x = 0.95 * math.sin(ph) * math.sin(th); y = -0.95 * math.sin(ph) * math.cos(th); z = 0.62 * math.cos(ph)
        n = Vector((x / 0.95 ** 2, y / 0.95 ** 2, z / 0.62 ** 2)).normalized()
        o = sphere('spot', r, (x, y, z), spot, scale=(1, 1, 0.3))
        o.rotation_euler = n.to_track_quat('Z', 'Y').to_euler()
    for o in bpy.context.scene.objects:
        if o.type == 'MESH':
            o.location.z += 0.12


@sym
def H3():   # eyeball under a green slime lid
    white = K.gummy('eye', '#fffaf6', '#ffb3c4', sss=0.4, rough=0.12, coat=0.9)
    sphere('eye', 0.78, (0, 0, -0.08), white, seg=64)
    iris = K.gummy('iris', '#8dff3a', '#138a2c', sss=0.3, rough=0.08, coat=1.0)
    sphere('iris', 0.34, (0.06, -0.62, -0.2), iris, scale=(1, 0.45, 1))
    pupil = K.plastic('pupil', '#120a1c', rough=0.15, coat=1.0)
    sphere('pupil', 0.16, (0.07, -0.76, -0.2), pupil, scale=(1, 0.35, 1))
    sphere('glint', 0.06, (-0.04, -0.82, -0.1), K.glow('glint', '#ffffff', 6))
    # red veins over the white
    vein = K.plastic('vein', '#e0254f', rough=0.4)
    for path in ([(-0.75, -0.35), (-0.5, -0.3), (-0.38, -0.42), (-0.25, -0.38)], [(-0.6, -0.65), (-0.42, -0.55), (-0.3, -0.62)],
                 [(0.72, -0.4), (0.52, -0.42), (0.44, -0.3)], [(0.55, -0.68), (0.4, -0.6)]):
        pts = []
        for x, z in path:
            y = -math.sqrt(max(0.79 ** 2 - x ** 2 - (z + 0.08) ** 2, 0))
            pts.append((x, y, z))
        tube('vein', pts, 0.018, vein, cyclic=False)
    # slime lid: the top of a slightly bigger ball, with drips hanging over the front
    slime = K.gummy('slime', '#7dff3a', '#1d9a2c', sss=0.9, rough=0.08, coat=0.8)
    lid = [(0.0, 0.76)] + [(0.83 * math.sin(t), -0.08 + 0.84 * math.cos(t)) for t in [i / 30 * math.pi * 0.4 for i in range(1, 31)]]
    lid += [(0.8, 0.12), (0.0, 0.12)]
    lathe('lid', lid, slime)
    for x, z, ln in [(-0.5, 0.08, 0.12), (-0.12, 0.13, 0.2), (0.32, 0.11, 0.1)]:
        y = -math.sqrt(max(0.82 ** 2 - x ** 2 - (z + 0.08) ** 2, 0))
        sphere('drip', 0.12, (x, y + 0.02, z - ln / 2), slime, scale=(1, 0.7, 1 + ln * 2))
        sphere('drop', 0.1, (x, y - 0.01, z - ln - 0.04), slime)
    for o in bpy.context.scene.objects:
        if o.type in ('MESH', 'CURVE'):
            o.location.z += 0.05


@sym
def H4():   # atom: glossy nucleus, three gold orbits, glowing electrons
    a, b = 0.95, 0.33
    gold = K.plastic('orbit', '#ffd23a', rough=0.2, metal=0.35, coat=1.0)
    K.setin(K.bsdf_of(gold), 'Emission Color', K.srgb('#ffae00')); K.setin(K.bsdf_of(gold), 'Emission Strength', 0.3)
    eon = K.glow('e', '#5ff3ff', 3.0)
    for k, ang in enumerate((0, 60, 120)):
        phi = math.radians(ang)
        ring = []
        for i in range(96):
            t = 2 * math.pi * i / 96
            x, z = a * math.cos(t), b * math.sin(t)
            ring.append((x * math.cos(phi) - z * math.sin(phi), -0.28 * math.sin(t), x * math.sin(phi) + z * math.cos(phi)))
        tube('orbit', ring, 0.065, gold)
        t = [0.4, 2.6, 4.6][k]
        x, z = a * math.cos(t), b * math.sin(t)
        sphere('e', 0.13, (x * math.cos(phi) - z * math.sin(phi), -0.28 * math.sin(t) - 0.02, x * math.sin(phi) + z * math.cos(phi)), eon)
    pr = K.gummy('p', '#ff5a3c', '#a8101c', sss=0.4, rough=0.12, coat=1.0)
    nu = K.gummy('n', '#ffd84a', '#d97800', sss=0.4, rough=0.12, coat=1.0)
    for i, (x, y, z) in enumerate([(0, -0.08, 0), (0.15, 0, 0.1), (-0.15, 0, 0.08), (0.05, 0.02, -0.15), (-0.08, -0.12, -0.12),
                                   (0.12, -0.14, -0.06), (-0.04, -0.18, 0.12)]):
        sphere('nuc', 0.2, (x * 1.3, y * 1.3, z * 1.3), pr if i % 2 else nu)


@sym
def S():    # bonus: iron cauldron of bubbling green goo
    iron = K.plastic('iron', '#4a3a6e', rough=0.32, metal=0.55, coat=0.4)
    lathe('pot', [(0.0, -0.72), (0.42, -0.72), (0.66, -0.55), (0.8, -0.25), (0.8, 0.02), (0.72, 0.2), (0.6, 0.24), (0.0, 0.24)], iron)
    tube('rim', [(0.78 * math.cos(2 * math.pi * i / 64), 0.78 * math.sin(2 * math.pi * i / 64), 0.24) for i in range(64)], 0.09, iron)
    for x in (-0.42, 0.42):
        sphere('leg', 0.12, (x, -0.2, -0.78), iron, scale=(1, 1, 1.2))
    goo = K.gummy('goo', '#8dff3a', '#18a02c', sss=0.9, rough=0.06, coat=0.7)
    K.setin(K.bsdf_of(goo), 'Emission Color', K.srgb('#6dff2a')); K.setin(K.bsdf_of(goo), 'Emission Strength', 0.6)
    for x, y, z, r in [(-0.45, -0.1, 0.3, 0.25), (-0.12, -0.2, 0.38, 0.3), (0.22, -0.12, 0.4, 0.28), (0.5, 0.0, 0.3, 0.22),
                       (0.0, 0.2, 0.32, 0.3), (-0.3, 0.25, 0.3, 0.22), (0.35, 0.25, 0.3, 0.22), (0.08, -0.36, 0.28, 0.18)]:
        sphere('goo', r, (x, y, z), goo, scale=(1, 1, 0.8))
    bub = K.plastic('bub', '#eaffc4', rough=0.08, coat=1.0)
    for x, z, r in [(-0.2, 0.78, 0.07), (0.14, 0.92, 0.05), (0.32, 0.72, 0.06)]:
        sphere('b', r, (x, -0.2, z), bub)
    gl = bpy.data.lights.new('goo', 'POINT'); gl.energy = 80; gl.color = (0.6, 1.0, 0.4)
    go = bpy.data.objects.new('goo', gl); bpy.context.scene.collection.objects.link(go); go.location = (0, -0.6, 0.8)
    for o in bpy.context.scene.objects:
        if o.type in ('MESH', 'CURVE'):
            o.location.z += 0.08


# ---------------------------------------------------------------- multiplier orbs: candy ball on a spiky burst
TIERS = [('#5fe04a', '#1a7f30'), ('#3fa9ff', '#1046b8'), ('#b45cff', '#4f0fa8'), ('#ff5a3c', '#a60f1c'), ('#ffcc22', '#c45a00')]
SPIKES = [10, 11, 12, 14, 16]


def orb(t):
    mid, deep = TIERS[t]
    pts = K.svgpts(star_pts(50, 50, 49, 37, SPIKES[t]))
    burst = K.candy('burst', K.fillet(pts, 0.04, seg=4), K.gummy('burst', deep, deep, sss=0.4, rough=0.15), depth=0.06, bevel=0.07)
    burst.location.y = 0.35
    sphere('ball', 0.66, (0, 0, 0), K.gummy('ball', mid, deep, sss=0.7, rough=0.1, coat=1.0), seg=64)


for _t in range(5):
    SYM['B%d' % _t] = (lambda t: (lambda: orb(t)))(_t)


# ---------------------------------------------------------------- M·A·X letters on gold-rimmed medallions
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'game', 'assets', 'fonts', 'lilita-one-400-latin.woff2')


def medallion(letter=None):
    face = K.plastic('face', '#3a1f6e', rough=0.25, coat=0.8)
    goldm = K.plastic('gold', '#ffd23a', rough=0.22, metal=0.35, coat=1.0)
    K.setin(K.bsdf_of(goldm), 'Emission Color', K.srgb('#ffae00')); K.setin(K.bsdf_of(goldm), 'Emission Strength', 0.35)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.82, depth=0.2, vertices=96, location=(0, 0.05, 0), rotation=(math.radians(90), 0, 0))
    d = bpy.context.active_object; d.data.materials.append(face)
    bv = d.modifiers.new('b', 'BEVEL'); bv.width = 0.05; bv.segments = 4
    for p in d.data.polygons: p.use_smooth = True
    tube('rim', [(0.84 * math.cos(2 * math.pi * i / 96), -0.06, 0.84 * math.sin(2 * math.pi * i / 96)) for i in range(96)], 0.08, goldm)
    if letter:
        cu = bpy.data.curves.new('L', 'FONT'); cu.body = letter
        cu.font = bpy.data.fonts.load(os.path.abspath(FONT))
        cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.size = 1.25; cu.extrude = 0.1; cu.bevel_depth = 0.035; cu.bevel_resolution = 4
        o = bpy.data.objects.new('L', cu); bpy.context.scene.collection.objects.link(o)
        o.rotation_euler = (math.radians(90), 0, 0); o.location = (0, -0.22, -0.02)
        o.data.materials.append(goldm)
    else:
        pts = K.svgpts(star_pts(50, 50, 30, 12, 4))
        st = K.candy('star', K.fillet(pts, 0.03), goldm, depth=0.05, bevel=0.06); st.location.y = -0.15


SYM['G'] = lambda: medallion()
for _l in 'MAX':
    SYM[_l] = (lambda l: (lambda: medallion(l)))(_l)


@sym
def HID():  # Hidden Lab padlock
    body = K.gummy('lock', '#a84dff', '#4a0f9e', sss=0.5, rough=0.1, coat=1.0)
    goldm = K.plastic('gold', '#ffc93a', rough=0.16, metal=1.0, coat=0.6)
    pts = K.svgpts([(16, 44), (84, 44), (84, 94), (16, 94)])
    K.candy('body', K.fillet(pts, 0.25, seg=8), body, depth=0.18, bevel=0.12, loc=(0, 0, -0.08))
    tube('shackle', [(0.4 * math.cos(math.pi * i / 32), 0.0, 0.18 + 0.4 * math.sin(math.pi * i / 32)) for i in range(33)]
         + [(-0.4, 0.0, 0.05)], 0.09, goldm, cyclic=False)
    tube('shackleR', [(0.4, 0.0, 0.18), (0.4, 0.0, 0.05)], 0.09, goldm, cyclic=False)
    sphere('hole', 0.11, (0, -0.33, -0.22), K.plastic('ink', '#1a0c26', rough=0.4), scale=(1, 0.4, 1))
    sphere('slot', 0.06, (0, -0.33, -0.38), K.plastic('ink2', '#1a0c26', rough=0.4), scale=(1, 0.4, 2.0))


# ---------------------------------------------------------------- main
ids = IDS or list(SYM)
for sid in ids:
    K.reset_scene()
    SYM[sid]()
    path = os.path.join(OUT, sid + '.png')
    K.render(path)
    K.outline(path)
    print('RENDERED', sid, path)
