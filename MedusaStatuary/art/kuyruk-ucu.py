"""kuyruk-ucu.py: Medusa's tail tip (game/assets/art/maskot/tailEnd.webp) painted from her own tail.

Audit round 2 (3 Dec 2026, red 1): the old tip was the background's painted tail tip, mirrored; its greens and scale size differ
from the torso's tail, so a vertical seam showed where they met (phone game, every bonus scene). Root fix: the tip is the torso's
OWN tail paint (maskot/torso + maskot/tail, the same canvas), warped along a hook that starts exactly at the torso's cut
(texture x 115) heading left, turns up and over, and tapers to a point. The first stretch reads the columns just left of the cut,
so colour, scale size, outline and belly line run on without a break; further along, the straight part of the tail is reused with
short cross-fades (the scales are hand-painted, not periodic). No new image call.

    python art/kuyruk-ucu.py [--onizleme <png>]
Writes game/assets/art/maskot/tailEnd.webp and prints the part's placement for game/assets/maskot.json and sahne-oyun.js."""
import os, sys, json, math
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
M = os.path.join(HERE, '..', 'game', 'assets', 'art', 'maskot')
torso = Image.open(os.path.join(M, 'torso.webp')).convert('RGBA')
tail = Image.open(os.path.join(M, 'tail.webp')).convert('RGBA')
src = Image.new('RGBA', torso.size); src.alpha_composite(tail); src.alpha_composite(torso)
S = np.array(src).astype(np.float32)
SH, SW = S.shape[:2]

# the tail band in each source column (rows below the skirt): its centre and half thickness
CUT = 115                                   # the torso's cut (texture x); the tip starts here
cen = np.zeros(SW, np.float32); half = np.zeros(SW, np.float32)
for x in range(0, 260):
    col = np.where(S[250:, x, 3] > 128)[0]
    if len(col): cen[x] = 250 + (col.min() + col.max()) / 2; half[x] = (col.max() - col.min()) / 2
W0 = 2 * half[CUT]                          # thickness at the cut (~123)
OV = 3                                      # the tip starts 3 px inside the torso (same pixels, behind it: no hairline at the cut)
ST = CUT + OV
TH0 = math.pi - math.atan2(cen[CUT + 15] - cen[CUT - 25], 40)   # the tail's own heading at the cut (slightly downhill to the left)

# source column for an arclength s along the tip: first the columns just left of the cut (115 -> 70, the tail's own
# continuation), then the straight body of the tail (240 -> 125) again and again, each wrap cross-faded over BL px
SEG = [(ST, 70)] + [(240, 125)] * 12
BL = 22.0
def kaynak(u_len):
    """u_len: source length travelled -> list of (column, weight) (one or two columns while cross-fading)"""
    pos = 0.0
    for i, (a, b) in enumerate(SEG):
        n = a - b
        if u_len <= pos + n:
            x = a - (u_len - pos); out = [(x, 1.0)]
            if i + 1 < len(SEG) and u_len > pos + n - BL:            # fade into the next segment's start
                t = (u_len - (pos + n - BL)) / BL; a2 = SEG[i + 1][0]
                out = [(x, 1 - t), (a2 - (u_len - (pos + n - BL)) + BL - BL, t)]
            return out
        pos += n - BL if i + 1 < len(SEG) else n
    return [(SEG[-1][1], 1.0)]

# the hook: start heading left at the cut; a short straight, then it turns right (up, then over towards the body), the radius
# shrinking towards the tip; the thickness tapers to a point
L = float(os.environ.get("KU_L", 480)); N = 1400
s = np.linspace(0, L, N); ds = s[1] - s[0]
w = W0 * np.clip(1 - 0.94 * (s / L) ** 1.15, 0.04, 1)
# curvature: zero for the first 40 px, then rising towards the tip; never tighter than the band's half width allows (no fold on
# the inside), scaled so the hook turns TURN degrees in all (belly on the outside, the tip pointing back over the tail)
TURN = float(os.environ.get("KU_TURN", 215))
g = np.clip((s - 40) / (L - 40), 0, 1) ** 1.2
def kv(A): return np.minimum(A * g, 0.8 / (w / 2))
lo, hi = 0.0, 1.0
for _ in range(60):
    A = (lo + hi) / 2
    if np.sum(kv(A)) * ds < math.radians(TURN): lo = A
    else: hi = A
kap = kv(A)
th = TH0 + np.concatenate([[0], np.cumsum(kap[:-1] * ds)])   # heading: pi = west; growing angle = turning up (y down)
px = np.zeros(N); py = np.zeros(N)
for i in range(1, N):
    px[i] = px[i - 1] + math.cos(th[i - 1]) * ds
    py[i] = py[i - 1] + math.sin(th[i - 1]) * ds
# heading pi (west): cos=-1; adding angle turns pi -> 3pi/2 where sin = -1, i.e. up on screen. Good: the hook curls up.
# the source length travelled: scales shrink with the thickness
ul = np.concatenate([[0], np.cumsum((W0 / w[:-1]) * ds)])
nx = np.sin(th); ny = -np.cos(th)             # normal of the heading: at the start (west) it points down = the belly side

# canvas: the start point sits where the old tip met the torso (old tip canvas x 352, centre row of the cut)
pad = 6
x0 = px.min() - W0 / 2 - pad; y0 = (py - w / 2).min() - pad
x1 = px.max() + 2; y1 = (py + w / 2).max() + pad
CW = int(math.ceil(x1 - x0)) + 1; CH = int(math.ceil(y1 - y0)) + 1
ox, oy = -x0, -y0                             # start point in canvas px
yy, xx = np.mgrid[0:CH, 0:CW].astype(np.float32)
P = np.stack([xx.ravel() - ox, yy.ravel() - oy], 1)
out = np.zeros((P.shape[0], 4), np.float32); best = np.full(P.shape[0], 1e9, np.float32); idx = np.zeros(P.shape[0], np.int32)
pts = np.stack([px, py], 1).astype(np.float32)
for k in range(0, P.shape[0], 4000):
    q = P[k:k + 4000]
    d2 = ((q[:, None, :] - pts[None, :, :]) ** 2).sum(2)
    i = d2.argmin(1); best[k:k + 4000] = d2[np.arange(len(q)), i]; idx[k:k + 4000] = i
dx = P[:, 0] - px[idx]; dy = P[:, 1] - py[idx]
dn = dx * nx[idx] + dy * ny[idx]               # signed distance across (+ = belly side)
dt = dx * np.cos(th[idx]) + dy * np.sin(th[idx])   # along (only the ends matter)
hw = w[idx] / 2
ok = (np.abs(dn) <= hw + 1) & (dt > -1.5) & ~((idx == N - 1) & (dt > 0.5))
ok &= ~((idx == 0) & (dt < -0.5))               # nothing behind the start (the torso is there)

def sample(xs, ys):
    xs = np.clip(xs, 0, SW - 1.001); ys = np.clip(ys, 0, SH - 1.001)
    x0_ = np.floor(xs).astype(int); y0_ = np.floor(ys).astype(int); fx = (xs - x0_)[:, None]; fy = (ys - y0_)[:, None]
    a = S[y0_, x0_]; b = S[y0_, x0_ + 1]; c = S[y0_ + 1, x0_]; d = S[y0_ + 1, x0_ + 1]
    # premultiplied bilinear
    def pm(v): return np.concatenate([v[:, :3] * v[:, 3:4] / 255, v[:, 3:4]], 1)
    r = pm(a) * (1 - fx) * (1 - fy) + pm(b) * fx * (1 - fy) + pm(c) * (1 - fx) * fy + pm(d) * fx * fy
    return r

sel = np.where(ok)[0]
acc = np.zeros((len(sel), 4), np.float32)
vfrac = np.clip(dn[sel] / hw[sel], -1, 1)       # -1 top outline .. +1 belly outline
ulen = ul[idx[sel]]
# one or two source columns per pixel (cross-fades): vectorised over the segment table
cols = [kaynak(u) for u in ulen]
wsum = np.zeros(len(sel), np.float32)
for slot in (0, 1):
    xs = np.array([c[slot][0] if len(c) > slot else 0 for c in cols], np.float32)
    ws = np.array([c[slot][1] if len(c) > slot else 0 for c in cols], np.float32)
    xi = np.clip(np.round(xs).astype(int), 0, 259)
    ys = cen[xi] + vfrac * half[xi]
    acc += sample(xs, ys) * ws[:, None]; wsum += ws
acc /= np.maximum(wsum, 1e-6)[:, None]
# soft edge across the band and at the very tip
edge = np.clip(hw[sel] + 0.7 - np.abs(dn[sel]), 0, 1)
acc *= edge[:, None]
out[sel] = acc
rgb = np.where(out[:, 3:4] > 0, out[:, :3] * 255 / np.maximum(out[:, 3:4], 1e-6), 0)
img = np.concatenate([rgb, out[:, 3:4]], 1).reshape(CH, CW, 4).clip(0, 255).astype(np.uint8)
im = Image.fromarray(img, 'RGBA')

# placement: the start point (canvas ox, oy) = the torso's cut, centre row (torso texture x 115, row cen[115]); texture px are
# 2x design units; the torso part: x 39.6, y 5 in Medusa's view, pivot (0.7552, 0.0513) of 302.5 x 210.5
TW, TH = torso.size
piv = (0.7552 * TW, 0.0513 * TH)
lx = (ST - piv[0] - ox) / 2; ly = (cen[ST] - piv[1] - oy) / 2
# the canvas includes 1 px right of the start: trim nothing; report
bbox = im.getbbox()
yaz = os.path.join(M, 'tailEnd.webp')
im.save(yaz, quality=92, method=6)
rap = {'size': [round(CW / 2, 2), round(CH / 2, 2)], 'x': round(lx, 2), 'y': round(ly, 2), 'canvas': [CW, CH], 'start': [round(ox, 1), round(oy, 1)],
       'view_left': round(39.6 + lx + bbox[0] / 2, 2), 'view_top': round(5 + ly + bbox[1] / 2, 2), 'view_bottom': round(5 + ly + bbox[3] / 2, 2),
       'turn_deg': round(math.degrees(th[-1] - TH0), 1), 'th0': round(math.degrees(TH0), 1)}
print(json.dumps(rap))
if '--onizleme' in sys.argv:
    o = sys.argv[sys.argv.index('--onizleme') + 1]
    # the torso with the new tip, on a mid grey, 1:1
    can = Image.new('RGBA', (TW + CW + 40, max(TH, CH) + 300), (90, 100, 110, 255))
    # place: canvas start point (ox, oy) on the torso's (CUT, cen[CUT])
    TX = int(round(ox - ST)) + 20; TY = int(round(oy - cen[ST])) + 150
    can.alpha_composite(im, (20, 150)); can.alpha_composite(torso, (TX, TY))
    can.convert('RGB').save(o)
