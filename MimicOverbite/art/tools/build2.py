# Mimic Overbite art build, part 2: background plates, logo, bonus emblems, code-made fx sprites.
# Usage: python tools/build2.py   (adds to out/ and out/_manifest.json)
import os, sys, json, math
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from keylib import key_green, comps, take, trim
import build as B

OUT = B.OUT
MAN = json.load(open(os.path.join(OUT, '_manifest.json')))
B.MAN = MAN


def grade_plate(im, sat=0.92, blur=1.6):
    im = ImageEnhance.Color(im).enhance(sat)
    return im.filter(ImageFilter.GaussianBlur(blur))


def floor_dark(im, start, strength=0.55):
    """Darken the bottom band (bar zone) towards a calm slate-violet floor."""
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    H = a.shape[0]
    y = np.arange(H)[:, None]
    t = np.clip((y - start * H) / ((1 - start) * H), 0, 1) ** 1.2
    k = 1 - strength * t
    tint = np.array([34, 28, 44], np.float32)
    a = a * k[..., None] + tint * (1 - k[..., None]) * 0.35
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def build_bg():
    p = B.raw('b1')                                   # 1024 x 1536
    g = grade_plate(p)
    land = g.crop((0, 470, 1024, 1046))               # 16:9 band: vault wall + floor
    land = floor_dark(land.resize((1920, 1080), Image.LANCZOS), 0.80)
    B.save(land, 'bg/plate_land.webp', 'landscape background plate 1920x1080 (= 1280x720 x1.5), far layer', q=88)
    port = g.crop((80, 0, 944, 1536)).resize((1080, 1920), Image.LANCZOS)
    port = floor_dark(port, 0.74)
    B.save(port, 'bg/plate_port.webp', 'portrait background plate 1080x1920 (= 720x1280 x1.5), far layer', q=88)
    # store backgrounds: brighter, livelier version of the same room, no text
    sl = ImageEnhance.Brightness(ImageEnhance.Color(p.crop((0, 400, 1024, 976))).enhance(1.12)).enhance(1.16)
    B.save(sl.resize((1920, 1080), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2)), 'store/cover_bg.webp', 'store 16:9 bright background', q=90)
    sp = ImageEnhance.Brightness(ImageEnhance.Color(p.crop((62, 280, 962, 1480))).enhance(1.12)).enhance(1.16)
    B.save(sp.resize((900, 1200), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.0)), 'store/tile_bg.webp', 'store 3:4 bright background', q=90)


def build_logo():
    k = key_green(B.raw('t1'))
    lg, _ = trim(k)
    w = min(1200, lg.width)
    B.save(B.rs(lg, w), 'logo/logo.webp', 'painted logo MIMIC / OVERBITE, game ~20% of screen width')
    B.save(B.rs(lg, 512), 'logo/logo_512.webp', 'small logo (portrait / loader)')


EMB = ['feeding', 'fillings', 'crown', 'openwide', 'mystery', 'bait', 'ladder', 'blank']
EMB_NOTE = dict(feeding='Feeding Time (normal bonus)', fillings='Gold Fillings (super bonus)', crown='Gold Crown (one-spin buy)',
                openwide='Open Wide (hidden top bonus)', mystery='Mystery Chest (mode card)', bait='Extra Bait (ante)',
                ladder='tooth ladder (rules / intro panel)', blank='No bonus (Mystery blank card)')


def build_bonus():
    k = key_green(B.raw('n1'))
    cs, lab = comps(k, min_area=2000, join=4)
    cs = B.reading(cs, gap=150)
    big = [c for c in cs if c['area'] > 20000]
    assert len(big) == 8, [c['area'] for c in cs]
    for n, c in zip(EMB, big):
        im, _ = take(k, lab, [c], pad=2)
        im, _ = trim(im)
        s = max(im.size)
        can = Image.new('RGBA', (s, s), (0, 0, 0, 0))
        can.alpha_composite(im, ((s - im.width) // 2, (s - im.height) // 2))
        B.save(B.rs(can, 384), 'bonus/%s.webp' % n, EMB_NOTE[n] + ', round emblem 384')


def soft_dot(r, col, size):
    yy, xx = np.mgrid[0:size, 0:size] - (size - 1) / 2
    d = np.hypot(xx, yy) / r
    a = np.clip(1 - d, 0, 1) ** 2
    out = np.zeros((size, size, 4), np.float32)
    out[..., :3] = col
    out[..., 3] = a * 255
    return B.img(out)


def build_fx():
    # light shaft: soft slanted beam, fades at both ends (screen / add blend)
    W, H = 360, 1100
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    t = yy / H
    cx = W * (0.62 - 0.24 * t)
    half = W * (0.16 + 0.14 * t)
    edge = np.clip(1 - np.abs(xx - cx) / half, 0, 1) ** 1.6
    a = edge * np.clip(t / 0.15, 0, 1) * np.clip((1 - t) / 0.45, 0, 1) * 0.55
    beam = np.dstack([np.full_like(a, 214), np.full_like(a, 214), np.full_like(a, 255), a * 255])
    B.save(B.img(beam).filter(ImageFilter.GaussianBlur(6)), 'fx/beam.webp', 'moonlight shaft (add/screen, slow alpha breathing)')
    B.save(soft_dot(1.0, (235, 230, 255), 48), 'fx/dust.webp', 'dust mote in the beam')
    # glint: 4-point star
    S = 128
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) - (S - 1) / 2
    r = np.hypot(xx, yy) / (S / 2)
    star = np.clip(1 - (np.abs(xx) * np.abs(yy)) ** 0.5 / 7, 0, 1) * np.clip(1 - r, 0, 1) ** 1.5
    core = np.clip(1 - r * 4, 0, 1)
    a = np.clip(star + core, 0, 1)
    g = np.dstack([np.full_like(a, 255), np.full_like(a, 244), np.full_like(a, 200), a * 255])
    B.save(B.img(g), 'fx/glint.webp', 'gold glint (coin heaps, gold teeth)')
    # wine drop and potion bubble
    S = 64
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([16, 22, 48, 58], fill=(150, 10, 30, 255)); d.polygon([(32, 2), (18, 34), (46, 34)], fill=(150, 10, 30, 255))
    d.ellipse([22, 32, 30, 42], fill=(255, 140, 150, 220))
    B.save(im.filter(ImageFilter.GaussianBlur(0.6)), 'fx/drop_wine.webp', 'wine drop (goblet win)')
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([6, 6, 58, 58], outline=(170, 255, 190, 230), width=4); d.ellipse([16, 14, 28, 24], fill=(240, 255, 245, 230))
    B.save(im.filter(ImageFilter.GaussianBlur(0.6)), 'fx/bubble.webp', 'potion bubble / foam')
    B.save(soft_dot(1.0, (255, 214, 120), 96), 'fx/glow_gold.webp', 'soft gold glow (tooth plating, bonus belch)')
    B.save(soft_dot(1.0, (120, 255, 240), 96), 'fx/glow_teal.webp', 'soft turquoise glow (keyhole, lock)')


if __name__ == '__main__':
    build_bg(); build_logo(); build_bonus(); build_fx()
    json.dump(MAN, open(os.path.join(OUT, '_manifest.json'), 'w'), indent=1)
    print('ok', len(MAN))
