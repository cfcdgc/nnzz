"""Cuts every transparent sheet of the art wave into named parts under art/parca/<group>/ (1 Dec 2026). python kes_hepsi.py
Components are found by alpha (kes.comps); pieces that the model drew touching are split at an empty column (verified)."""
import os, numpy as np
from PIL import Image
from kes import comps, cut
from scipy import ndimage as ndi
H = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(H, 'raw'); OUT = os.path.join(H, '..', 'parca')
def load(n): return np.asarray(Image.open(os.path.join(RAW, n)).convert('RGBA')).copy()
def save(p, grp, name):
    d = os.path.join(OUT, grp); os.makedirs(d, exist_ok=True)
    ys, xs = np.where(p[..., 3] > 6)
    p = p[max(0, ys.min() - 4):ys.max() + 5, max(0, xs.min() - 4):xs.max() + 5]
    Image.fromarray(p).save(os.path.join(d, name + '.png'), optimize=True); print(grp, name, p.shape[1], 'x', p.shape[0])
def by_comp(sheet, grp, names, **kw):
    a = load(sheet); cs = comps(a, **kw)
    assert len(cs) == len(names), (sheet, len(cs), len(names))
    for c, n in zip(cs, names):
        if n != '-': save(cut(a, c), grp, n)
def box(a, x0, y0, x1, y1):
    p = np.zeros_like(a); p[y0:y1, x0:x1] = a[y0:y1, x0:x1]; return p[y0:y1, x0:x1]

# wheel material swatches (inset 12 px: no edge bevel)
a = load('s_tex.png')
for c, n in zip(comps(a), ['ivory', 'emerald', 'sapphire', 'violet', 'ruby', 'tealblack']):
    x0, y0, x1, y1 = c[1]; save(a[y0 + 12:y1 - 12, x0 + 12:x1 - 12], 'cark/doku', 'tex_' + n)
# stand + small wheel hardware
a = load('s_stand.png'); cs = comps(a)
stand = cut(a, cs[0]); save(stand, 'cark', 'stand_full')   # reference only (has the axle crossbar); the scene uses post_l / post_r / plinth
st = np.asarray(Image.open(os.path.join(OUT, 'cark', 'stand_full.png'))).astype(np.float32).copy(); sh, sw = st.shape[:2]
for x0, x1 in [(110, 236), (sw - 236, sw - 110)]:          # paint over the crossbar bracket: interpolate the shaft vertically
    top, bot = st[418, x0:x1].copy(), st[568, x0:x1].copy()
    for yy in range(419, 568): t = (yy - 418) / 150; st[yy, x0:x1] = top * (1 - t) + bot * t
st = st.astype(np.uint8); YY, XX = np.mgrid[:sh, :sw]; br = (YY >= 410) & (YY < 575)
for nm, m in [('post_l', (((YY < 820) & (XX < 200)) | ((YY >= 820) & (YY < 880) & (XX < 262))) & ~(br & (XX >= 200))),
              ('post_r', (((YY < 820) & (XX > sw - 200)) | ((YY >= 820) & (YY < 880) & (XX > sw - 262))) & ~(br & (XX <= sw - 200))),
              ('plinth', YY >= 872)]:
    q = st.copy(); q[..., 3] = np.where(m, q[..., 3], 0); save(q, 'cark', nm)
for c, n in zip(cs[1:], ['rim_handle', 'hub_cap', 'stud']): save(cut(a, c), 'cark', n)
# plates: low/mid short+wide by component; top row glows together -> split at the empty column x=500
by_comp('s_plates.png', 'levha', ['plate_low_s', 'plate_low_w', 'plate_mid_s', 'plate_mid_w', '-'])
a = load('s_plates.png'); save(box(a, 0, 636, 500, 990), 'levha', 'plate_top_s'); save(box(a, 500, 636, 1536, 990), 'levha', 'plate_top_w')
# knives
by_comp('s_knives.png', 'bicak', ['knife_stuck_l', 'knife_stuck_c', 'knife_stuck_r', 'knife_fly', 'knife_gold_fly', 'knife_gold_stuck',
                                  'knife_fire_fly', 'knife_fire_stuck', 'crack_1', 'crack_2'])
# heads (drawn touching through a 1-2 px gap: no dilation)
by_comp('s_asst_heads.png', 'asistan', ['head_calm2', 'head_brow', 'head_closeshave', 'head_wink'], merge=0, min_area=4000)
by_comp('s_thr_heads.png', 'atici', ['head_grin2', 'head_focus', 'head_delight', 'head_blindfold'], merge=0, min_area=4000)
by_comp('s_thr_rig.png', 'atici', ['body', 'head_grin', 'throwUpper', 'throwFore', 'coatTail', 'wheelUpper', 'wheelFore', 'fanHand'])
# background props
a = load('s_crowd.png'); cs = comps(a)
strip = cut(a, cs[0], pad=0)
y0 = cs[0][1][1]
save(box(a, 0, 0, 1536, 190), 'arkaplan', 'crowd_near'); save(box(a, 0, 186, 1536, 327), 'arkaplan', 'crowd_far')
g = box(a, 0, 327, 1536, 470); m = g[..., 3] > 20; lab, n = ndi.label(ndi.binary_dilation(m, iterations=4))
k = np.argmax(ndi.sum(m, lab, range(1, n + 1))) + 1; g[..., 3] = np.where(lab == k, g[..., 3], 0); save(g, 'arkaplan', 'garland_1')   # drop garland_2's ends
for c, n in zip(cs[1:], ['garland_2', 'garland_3', 'rope', 'knife_case']): save(cut(a, c), 'arkaplan', n)
# logo
by_comp('s_logo.png', 'logo', ['logo'], merge=12, min_area=200000)

# light / fx sheets painted on black: alpha = brightness (unpremultiplied), for add/screen blending
def black_to_alpha(n):
    a = load(n).astype(np.float32); m = a[..., :3].max(-1)
    al = np.clip((m - 6) / 249, 0, 1) ** 0.9 * 255
    rgb = np.clip(a[..., :3] / np.maximum(al[..., None] / 255, 1e-3), 0, 255)
    return np.dstack([rgb, al]).astype(np.uint8)
FXBOX = {'fire_ring': (0, 0, 600, 490), 'fire_tongue': (600, 0, 960, 500), 'embers': (960, 0, 1536, 500),
         'death_mist_ring': (0, 490, 600, 1024), 'death_cone': (600, 500, 960, 1024), 'death_smoke': (960, 500, 1536, 1024)}
for n, grp, names in [('s_lights_v2.png', 'isik', ['beam_violet', 'beam_blue', 'cone_white', 'lamp_flare', 'haze', 'halo_ring']),
                      ('s_fx_v2.png', 'isik', list(FXBOX))]:
    a = black_to_alpha(n); cs = comps(a, thr=60, merge=6, min_area=150)
    # glows overlap: give every pixel to its nearest bright core (cores found at alpha > 60); fx cores are grouped by layout box
    core = np.zeros(a.shape[:2], np.int32)
    for k, c in enumerate(cs):
        if 'fx' in n:
            cx, cy = (c[1][0] + c[1][2]) / 2, (c[1][1] + c[1][3]) / 2
            k = [j for j, b in enumerate(FXBOX.values()) if b[0] <= cx < b[2] and b[1] <= cy < b[3]][0]
        core[(c[3] == c[0]) & (a[..., 3] > 60)] = k + 1
    _, (iy, ix) = ndi.distance_transform_edt(core == 0, return_indices=True); owner = core[iy, ix]
    print(n, len(cs), 'cores')
    for k, nm in enumerate(names, 1):
        p = a.copy(); p[..., 3] = np.where((owner == k) & (p[..., 3] > 3), p[..., 3], 0); save(p, grp, nm)

# UI slots (final bonus structure, chef 1 Dec: Blindfold Act / Fire Wheel buys, Gold Knives ante, Death Wheel natural jackpot; no Mystery)
by_comp('s_emblems.png', 'arayuz', ['emb_blindfold', 'emb_firewheel', 'emb_goldknives'])
by_comp('s_cards.png', 'arayuz', ['card_blindfold', 'card_firewheel', '-', 'card_goldknives'])   # Death Wheel card: own sheet s_card_death (first one was rear-view, too suggestive)
Image.open(os.path.join(RAW, 's_card_death.png')).convert('RGBA').resize((768, 576), Image.LANCZOS).save(os.path.join(OUT, 'arayuz', 'card_deathwheel.png'))
by_comp('s_panels.png', 'arayuz', ['intro_1_wheel', 'intro_2_goldknives', 'intro_3_blindfold', 'rules_closeshave'])

# assistant rig sheet + wheel rim (first wave)
by_comp('s_asst_rig.png', 'asistan', ['head_calm', 'plume', 'upperArmL', 'upperArmR', 'body', 'freeArmKnife', 'forearmL', 'forearmR',
                                      'freeArmHip', 'cuffL', 'cuffR', 'ankleCuff'])
by_comp('s_rim.png', 'cark', ['rim_raw'])
