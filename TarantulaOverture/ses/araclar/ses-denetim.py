"""ses-denetim.py — the "nobody ships a sound unmeasured" gate (kits/ses, 25 Nov 2026).
No session has ever listened to the studio's sounds, so every pack is measured before it goes into a game.
This tool cannot tell whether a sound is GOOD; it finds what can be measured: thin wins, clipped or silent files,
"takes" that are the same recording, uneven levels, broken loop seams, a heavy pack.

    python araclar/ses-denetim.py <pack folder> [--cikti <dir>] [--rol <role>] [--boyut-mb 3.0] [--sayfa-yok]

  <pack folder>   a folder with manifest.json (format 2, written by ses-master.py) and its sound files.
                  Without a manifest every file is taken as a take of the event its name spells (tik_1.mp3, tik_2.mp3 ->
                  event "tik") with the role given by --rol (default win).
  --cikti         where the report goes (default <pack>/denetim): ses-denetim.json, ses-denetim.md (Turkish summary,
                  red / yellow / green), ses-denetim-<n>.png (waveform + spectrogram contact sheets), dinle.html
  --boyut-mb      pack size per format that turns the pack yellow (red at 1.6 x); default 3.0
Exit code: 1 when anything is red, else 0.   Needs numpy, scipy, PIL; ffmpeg for anything but WAV.

Per file     length, true peak, RMS, K-weighted loudness, clipping (full scale, flat tops, pile-up at the ceiling), DC,
             silence at the start and the end, energy share per band (<150, 150-300, 300-2k, 2k-8k, >8k Hz), centroid.
             A one-shot with nearly all its energy under 150 Hz is flagged: a phone speaker plays none of it.
             A ui / reel / land / multiplier sound whose hit comes late in the file is flagged (the answer to a press lags).
Per event    takes >= 3 for frequent events; similarity between takes (log-mel correlation; > 0.97 = the same take, red);
             level spread between takes and distance from the role's target; body share (150-300 Hz) of win / big /
             multiplier sounds; loop seam (sample step, level step, spectral step) for loops and music.
Per pack     missing and orphan files, byte-identical files, size per format.
Thresholds live in THR below; README.md explains them."""
import os, sys, json, html, itertools
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ses_ortak as so                                                    # noqa: E402

THR = dict(
    peak_red=-1.0, peak_yellow=-1.7,                 # true peak dBFS (ceiling -2, a lossy encode may overshoot a little)
    clip_full=1e-4, clip_flat=3, pile_red=(6.0, 0.05), pile_yellow=(3.5, 0.03),
    dc_yellow=0.01, dc_red=0.04,                     # mean / peak
    lead_ui=(0.012, 0.05), lead=(0.03, 0.12),        # silence before the sound (s): yellow, red
    tail=(0.25, 0.35),                               # silence after it: yellow when > 0.25 s and > 35 % of the file
    level_off=(4.0, 8.0),                            # dB from the role's target: yellow, red
    level_spread=(3.0, 5.0),                         # dB between the takes of one event: yellow, red
    dur_ratio=3.0,                                   # longest take / shortest take of one event (audible part): yellow
    same_take=0.97, alike=0.95,                      # log-mel correlation: red, yellow
    body_red=0.015, body_yellow=0.04,                # share of the energy in 150-300 Hz for win / big / multiplier
    late=(0.03, 0.07), late_tight=(0.06, 0.15),      # seconds until the hit: ui (yellow, red); reel / land / multiplier
    tone_yellow=0.90,                                # share of the energy at one frequency: a beep (foley roles only)
    sub_red=0.90, sub_yellow=0.75,                   # share under 150 Hz of a one-shot: a phone speaker plays none of it
    seam_step=(2.0, 4.0),                            # sample jump at the seam / largest move nearby: yellow, red
    seam_level=((3.0, 1.5), (6.0, 2.5)),             # dB step at the seam: yellow / red when above (dB, x the loop's own steps)
    seam_spec=(1.5, 2.5),                            # spectral step at the seam / the loop's own 90th percentile
    min_takes=3,
)
RED, YELLOW = 'kirmizi', 'sari'
ICON = {RED: 'KIRMIZI', YELLOW: 'SARI', 'yesil': 'YESIL'}


def analyse(path, role, is_loop, loop_pts, pre=None):
    x = pre.get(path) if pre else None
    if isinstance(x, Exception):
        raise x
    if x is None:
        x = so.decode(path)
    m = x.mean(axis=1)
    n = len(m); dur = n / so.SR
    r = dict(file=os.path.basename(path), bytes=os.path.getsize(path), dur=round(dur, 4), role=role)
    if n < 16 or np.abs(m).max() < 1e-4:
        r.update(empty=True); return r, x, m
    pk = float(np.abs(x).max())
    lead, tail = so.edges(m)
    shares, cen = so.band_shares(m)
    body = x[int(loop_pts[0] * so.SR):int(loop_pts[1] * so.SR)] if loop_pts else x
    r.update(empty=False, peak=round(so.db(pk), 2), truePeak=round(so.true_peak_db(x), 2), rms=round(so.db(np.sqrt((m ** 2).mean())), 2),
             loud=round(so.loud_mean(body) if is_loop else so.loud_window(x), 2), dc=round(float(abs(m.mean()) / pk), 5),
             lead=round(lead, 4), tail=round(tail, 4), bands={b[0]: round(s, 4) for b, s in zip(so.BANDS, shares)}, centroid=round(cen),
             clip=so.clip_stats(m), stereoSide=round(so.side_db(x), 1), tone=round(so.tone_share(m[:so.SR * 4]), 3),
             attack=round(so.attack_time(x), 3), hits=len(so.onsets(x)) if not is_loop else 0)
    if is_loop:
        r['seam'] = {k: round(v, 2) for k, v in so.seam_measure(body).items()}
    return r, x, m


def judge_file(r, role, is_loop, target, max_dur, tonal=False):
    f = []
    if r.get('empty'):
        return [(RED, 'bos', 'dosya boş ya da sessiz')]
    if r['truePeak'] > THR['peak_red']:
        f.append((RED, 'tepe', f"gerçek tepe {r['truePeak']:.1f} dBFS (tavan -2)"))
    elif r['truePeak'] > THR['peak_yellow']:
        f.append((YELLOW, 'tepe', f"gerçek tepe {r['truePeak']:.1f} dBFS (tavan -2)"))
    c = r['clip']
    if c['full'] > THR['clip_full'] or c['flat'] >= THR['clip_flat'] or (c['pile'] > THR['pile_red'][0] and c['top'] > THR['pile_red'][1]):
        f.append((RED, 'kirpilma', f"kırpılmış: düz tepe {c['flat']}, tavanda yığılma x{c['pile']:.1f} (örneklerin %{c['top'] * 100:.0f}'i tepede)"))
    elif c['pile'] > THR['pile_yellow'][0] and c['top'] > THR['pile_yellow'][1]:
        f.append((YELLOW, 'kirpilma', f"kırpılma şüphesi: tavanda yığılma x{c['pile']:.1f}"))
    if r['dc'] > THR['dc_red']:
        f.append((RED, 'dc', f"DC kayması tepe değerin %{r['dc'] * 100:.1f}'i"))
    elif r['dc'] > THR['dc_yellow']:
        f.append((YELLOW, 'dc', f"DC kayması tepe değerin %{r['dc'] * 100:.1f}'i"))
    if not is_loop and role != 'music':
        y, rd = THR['lead_ui'] if role == 'ui' else THR['lead']
        if r['lead'] > rd:
            f.append((RED, 'bas', f"başta {r['lead'] * 1000:.0f} ms sessizlik (ses geç gelir)"))
        elif r['lead'] > y:
            f.append((YELLOW, 'bas', f"başta {r['lead'] * 1000:.0f} ms sessizlik"))
        if role in so.TIGHT_ROLES:
            y, rd = THR['late'] if role == 'ui' else THR['late_tight']
            if r['attack'] > rd:
                f.append((RED, 'gecikme', f"vuruş dosyanın {r['attack'] * 1000:.0f}. ms'sinde (basışa / inişe geç cevap verir)"))
            elif r['attack'] > y:
                f.append((YELLOW, 'gecikme', f"vuruş dosyanın {r['attack'] * 1000:.0f}. ms'sinde"))
        if r['tail'] > THR['tail'][0] and r['tail'] > THR['tail'][1] * r['dur']:
            f.append((YELLOW, 'son', f"sonda {r['tail'] * 1000:.0f} ms sessizlik"))
        if max_dur and r['dur'] > max_dur * 1.15:
            f.append((YELLOW, 'sure', f"{r['dur']:.2f} sn (rol sınırı {max_dur} sn)"))
    off = r['loud'] - target
    if abs(off) > THR['level_off'][1]:
        f.append((RED, 'seviye', f"seviye {r['loud']:.1f} dB, rol hedefi {target:.0f} ({off:+.1f} dB)"))
    elif abs(off) > THR['level_off'][0]:
        f.append((YELLOW, 'seviye', f"seviye {r['loud']:.1f} dB, rol hedefi {target:.0f} ({off:+.1f} dB)"))
    if not is_loop and role != 'music':
        sub = r['bands']['<150']
        if sub > THR['sub_red']:
            f.append((RED, 'telefon', f"yalnızca alçak: enerjinin %{sub * 100:.0f}'i 150 Hz altında (telefon hoparlöründe duyulmaz)"))
        elif sub > THR['sub_yellow']:
            f.append((YELLOW, 'telefon', f"alçak ağırlıklı: enerjinin %{sub * 100:.0f}'i 150 Hz altında (telefonda zayıf kalır)"))
    if not is_loop and not tonal and role in ('ui', 'reel', 'land') and r['tone'] > THR['tone_yellow']:
        f.append((YELLOW, 'ton', f"saf ton: enerjinin %{r['tone'] * 100:.0f}'i tek frekansta (kayıt değil bip gibi)"))
    if role in so.BODY_ROLES and not is_loop:
        b = r['bands']['150-300']
        if b < THR['body_red']:
            f.append((RED, 'govde', f"ince: 150-300 Hz payı %{b * 100:.1f} (eşik %{THR['body_red'] * 100:.1f}); 2 kHz üstü %{(r['bands']['2k-8k'] + r['bands']['>8k']) * 100:.0f}"))
        elif b < THR['body_yellow']:
            f.append((YELLOW, 'govde', f"gövde zayıf: 150-300 Hz payı %{b * 100:.1f} (hedef >= %{THR['body_yellow'] * 100:.0f})"))
    if is_loop:
        s = r['seam']; lvl = abs(s['level']); (ya, yk), (ra, rk) = THR['seam_level']
        checks = [('örnek sıçraması', s['step'], THR['seam_step'][0], THR['seam_step'][1]),
                  ('seviye basamağı dB', lvl, max(ya, yk * s['levelRef']), max(ra, rk * s['levelRef'])),
                  ('spektral fark', s['spec'], THR['seam_spec'][0], THR['seam_spec'][1])]
        for label, val, y, rd in checks:
            if val > rd:
                f.append((RED, 'dikis', f"döngü dikişi bozuk: {label} {val:.1f} (eşik {rd:.1f})"))
            elif val > y:
                f.append((YELLOW, 'dikis', f"döngü dikişi şüpheli: {label} {val:.1f} (eşik {y:.1f})"))
    return f


def read_pack(pack, role_default):
    """-> (formats, events{name: dict(role, files[stems], loop, p, ...)}, music{name: dict}, manifest or None)"""
    man = so.load_json(os.path.join(pack, 'manifest.json'))
    if man and man.get('events') is not None:
        fmts = man.get('formats') or ['']
        ev = {}
        for name, e in man['events'].items():
            ev[name] = dict(role=e.get('role', role_default), files=list(e.get('files', [])), loop=e.get('loop'), p=e.get('p', 2), db=e.get('db'),
                            maxDur=e.get('maxDur'), alias=e.get('alias'), need=e.get('need'), tonal=bool(e.get('tonal') or e.get('series')), body=e.get('body'))
        mus = {t: dict(role='music', files=[v['file']] if v.get('file') else [], loop=v.get('loop'), alias=v.get('alias')) for t, v in (man.get('music') or {}).items()}
        return fmts, ev, mus, man
    ev, fmts = {}, []
    for fn in sorted(os.listdir(pack)):
        stem, ext = os.path.splitext(fn)
        if ext.lower() not in so.EXT_AUDIO:
            continue
        if ext[1:].lower() not in fmts:
            fmts.append(ext[1:].lower())
        head, _, tail = stem.rpartition('_')
        name = head if tail.isdigit() and head else stem
        e = ev.setdefault(name, dict(role='music' if name.startswith('music') else role_default, files=[], loop=None, p=1, db=None, maxDur=None, alias=None, need=None, tonal=False, body=None))
        if stem not in e['files']:
            e['files'].append(stem)
    for e in ev.values():
        if e['role'] in ('music', 'ambience'):
            e['loop'] = 'whole'
    return fmts, ev, {}, None


def path_of(pack, stem, fmt):
    return os.path.join(pack, stem if (os.path.splitext(stem)[1].lower() in so.EXT_AUDIO or not fmt) else stem + '.' + fmt)


# ---------------------------------------------------------------- contact sheet (PIL)
def _palette():
    stops = [(0, (10, 8, 24)), (0.3, (62, 22, 110)), (0.55, (170, 44, 96)), (0.8, (242, 136, 40)), (1, (252, 246, 180))]
    lut = np.zeros((256, 3), dtype=np.uint8)
    for i in range(256):
        t = i / 255
        for (a, ca), (b, cb) in zip(stops, stops[1:]):
            if a <= t <= b:
                k = (t - a) / (b - a); lut[i] = [int(ca[j] + (cb[j] - ca[j]) * k) for j in range(3)]; break
    return lut


def sheet(cells, out_base, title):
    """cells: list of dict(label, sub, level, m). One PNG per 48 cells: waveform over a log-frequency spectrogram."""
    from PIL import Image, ImageDraw, ImageFont
    from scipy import signal
    font = ImageFont.load_default()
    W, H, cols, per = 300, 132, 4, 48
    lut = _palette()
    edge = {RED: (232, 64, 64), YELLOW: (232, 190, 60), 'yesil': (70, 170, 90)}
    bank = so._mel_bank(2048, so.SR, n_mels=56, fmin=40.0, fmax=16000.0)
    mel = lambda f: 2595 * np.log10(1 + f / 700.0)
    ypos = lambda f: int(55 - (mel(f) - mel(40)) / (mel(16000) - mel(40)) * 55)
    pages = []
    for pg in range(0, len(cells), per):
        part = cells[pg:pg + per]
        rows = (len(part) + cols - 1) // cols
        img = Image.new('RGB', (cols * W + 8, rows * H + 30), (22, 18, 28))
        d = ImageDraw.Draw(img)
        d.text((8, 8), f'{title}   sayfa {pg // per + 1}/{(len(cells) + per - 1) // per}   ust: dalga, alt: spektrogram 40 Hz-16 kHz (cizgiler 150 / 300 / 2k / 8k Hz)', fill=(230, 226, 240), font=font)
        for i, c in enumerate(part):
            x0, y0 = 4 + (i % cols) * W, 26 + (i // cols) * H
            m = c['m']; col = edge[c['level']]
            d.rectangle([x0 + 1, y0 + 1, x0 + W - 4, y0 + H - 4], outline=col, width=2)
            d.text((x0 + 6, y0 + 4), c['label'][:44], fill=(240, 240, 240), font=font)
            d.text((x0 + 6, y0 + 15), c['sub'][:48], fill=col if c['level'] != 'yesil' else (160, 156, 176), font=font)
            ww, wh, wy = W - 14, 36, y0 + 28
            if len(m) > 8:
                pk = max(np.abs(m).max(), 1e-6)
                seg = np.array_split(m / pk, ww) if len(m) >= ww else [m[j:j + 1] / pk for j in range(len(m))]
                for j, s in enumerate(seg):
                    if len(s):
                        d.line([x0 + 6 + j, wy + wh / 2 - s.max() * wh / 2, x0 + 6 + j, wy + wh / 2 - s.min() * wh / 2], fill=(120, 200, 230))
                nf = 2048 if len(m) >= 2048 else 256
                mm = m if len(m) >= nf else np.concatenate([m, np.zeros(nf - len(m))])
                hop = max(32, (len(mm) - nf) // ww + 1)
                cnt = 1 + (len(mm) - nf) // hop
                idx = np.arange(nf)[None, :] + hop * np.arange(cnt)[:, None]
                sp = np.abs(np.fft.rfft(mm[idx] * np.hanning(nf), axis=1)) ** 2
                bk = bank if nf == 2048 else so._mel_bank(256, so.SR, n_mels=56, fmin=40.0, fmax=16000.0)
                e = 10 * np.log10(sp @ bk.T + 1e-20); e = np.clip((e - e.max() + 70) / 70, 0, 1)
                pic = Image.fromarray(lut[(e.T[::-1] * 255).astype(np.uint8)], 'RGB').resize((ww, 56), Image.BILINEAR)
                img.paste(pic, (x0 + 6, y0 + 68))
                for fz in (150, 300, 2000, 8000):
                    yy = y0 + 68 + ypos(fz); d.line([x0 + 6, yy, x0 + 12, yy], fill=(255, 255, 255))
        path = f'{out_base}-{pg // per + 1}.png'
        img.save(path, optimize=True); pages.append(path)
    return pages


# ---------------------------------------------------------------- main
def audit(pack, out, role_default='win', size_mb=3.0, make_sheet=True, quiet=False):
    fmts, events, music, man = read_pack(pack, role_default)
    main_fmt = fmts[0]
    files, findings, cells, ev_rows = {}, [], [], {}
    listed = set()

    def add(level, scope, code, text):
        findings.append(dict(level=level, scope=scope, code=code, text=text))

    everything = list(events.items()) + [('music:' + t, v) for t, v in music.items()]
    pre = so.decode_many([path_of(pack, stem, fmt) for _, e in everything for stem in e['files'] for fmt in fmts])
    for name, e in everything:
        role = e['role']; rc = so.ROLES.get(role, so.ROLES['win'])
        is_loop = bool(e.get('loop')) or role in ('music', 'ambience')
        target = e.get('db') if e.get('db') is not None else rc['db']
        takes = []
        if not e['files']:
            if not e.get('alias'):
                add(RED, name, 'dosya', 'olayın dosyası yok')
            ev_rows[name] = dict(role=role, takes=0, alias=(e.get('alias') or {}).get('of') if isinstance(e.get('alias'), dict) else e.get('alias'))
            continue
        for stem in e['files']:
            for fmt in fmts:
                p = path_of(pack, stem, fmt); listed.add(os.path.basename(p))
                if not os.path.exists(p):
                    add(RED, name, 'dosya', f'{os.path.basename(p)} manifestte var, klasörde yok'); continue
                lp = e['loop'] if isinstance(e.get('loop'), list) else None
                try:
                    r, x, m = analyse(p, role, is_loop, lp, pre); pre.pop(p, None)
                except Exception as err:                                  # an undecodable file is a red finding, not a crash
                    add(RED, name, 'cozme', f'{os.path.basename(p)} çözülemedi: {str(err)[:80]}'); continue
                r['event'] = name; r['fmt'] = fmt
                fl = judge_file(r, role, is_loop, target, e.get('maxDur') or rc['maxDur'], bool(e.get('tonal')))
                r['findings'] = [dict(level=a, code=b, text=c) for a, b, c in fl]
                for a, b, c in fl:
                    add(a, f'{name} / {r["file"]}', b, c)
                files[r['file']] = r
                if fmt == main_fmt:
                    takes.append((stem, r, m))
                    lvl = RED if any(a == RED for a, _, _ in fl) else YELLOW if fl else 'yesil'
                    sub = ('; '.join(c for _, _, c in fl) if fl else f"{r.get('dur', 0):.2f}s {r.get('loud', 0):.0f}dB  <300Hz %{(r['bands']['<150'] + r['bands']['150-300']) * 100:.0f}" if not r.get('empty') else 'bos')
                    cells.append(dict(label=f'{r["file"]}  [{role}]', sub=sub, level=lvl, m=m if len(m) < so.SR * 20 else m[:so.SR * 20]))
        good = [(s, r, m) for s, r, m in takes if not r.get('empty')]
        row = dict(role=role, takes=len(takes), target=target)
        need = e.get('need') or (THR['min_takes'] if (rc['frequent'] or e.get('p', 2) <= 1) and not is_loop else 1)
        if len(takes) < need:
            add(RED if (rc['frequent'] and e.get('p', 2) <= 1) or role in ('ui', 'reel', 'land') or e.get('need') else YELLOW, name, 'cekim', f'{len(takes)} çekim var, en az {need} gerekir (sık çalan ses tekrar eder)')
        if len(good) >= 2:
            louds = [r['loud'] for _, r, _ in good]; spread = max(louds) - min(louds); row['levelSpread'] = round(spread, 2)
            durs = [r['dur'] - r['tail'] - r['lead'] for _, r, _ in good]
            if not is_loop and min(durs) > 0 and max(durs) / min(durs) > THR['dur_ratio'] and max(durs) - min(durs) > 0.25:
                add(YELLOW, name, 'sure', f'çekim süreleri çok farklı: {min(durs):.2f} - {max(durs):.2f} sn (aynı olay gibi durmayabilir)')
            hits = [r['hits'] for _, r, _ in good]
            row['hits'] = hits
            if not is_loop and role in ('ui', 'reel', 'land') and max(hits) - min(hits) >= 2:
                add(YELLOW, name, 'vurus', f'çekimlerin vuruş sayısı farklı: {"/".join(str(h) for h in hits)} (tek vuruş ile takırtı aynı olay gibi durmaz)')
            if spread > THR['level_spread'][1]:
                add(RED, name, 'tutarlilik', f'çekimler arası seviye farkı {spread:.1f} dB')
            elif spread > THR['level_spread'][0]:
                add(YELLOW, name, 'tutarlilik', f'çekimler arası seviye farkı {spread:.1f} dB')
            if not is_loop:
                mels = [so.logmel(m) for _, _, m in good]; worst, pair = -1, None
                for i, j in itertools.combinations(range(len(good)), 2):
                    s = so.similarity(mels[i], mels[j])
                    if s > worst:
                        worst, pair = s, (good[i][0], good[j][0])
                row['maxSimilarity'] = round(worst, 3); row['mostAlike'] = pair
                if worst > THR['same_take']:
                    add(RED, name, 'ayni', f'{pair[0]} ve {pair[1]} aynı çekim (benzerlik {worst:.3f} > {THR["same_take"]})')
                elif worst > THR['alike']:
                    add(YELLOW, name, 'ayni', f'{pair[0]} ve {pair[1]} çok benzer (benzerlik {worst:.3f})')
        if good:
            row['loud'] = round(float(np.mean([r['loud'] for _, r, _ in good])), 1)
            row['dur'] = round(float(np.mean([r['dur'] for _, r, _ in good])), 2)
            row['body'] = round(float(np.mean([r['bands']['150-300'] for _, r, _ in good])), 4)
            row['low'] = round(float(np.mean([r['bands']['<150'] for _, r, _ in good])), 4)
            row['high'] = round(float(np.mean([r['bands']['2k-8k'] + r['bands']['>8k'] for _, r, _ in good])), 4)
            row['centroid'] = round(float(np.mean([r['centroid'] for _, r, _ in good])))
            row['tone'] = round(float(np.max([r['tone'] for _, r, _ in good])), 3)
        ev_rows[name] = row

    # pack level: orphans, duplicates, size per format
    on_disk = sorted(f for f in os.listdir(pack) if os.path.splitext(f)[1].lower() in so.EXT_AUDIO)
    for f in on_disk:
        if f not in listed:
            add(YELLOW, 'paket', 'artik', f'{f} klasörde var, manifestte yok')
    hashes = {}
    for f in on_disk:
        hashes.setdefault(so.sha256(os.path.join(pack, f)), []).append(f)
    for v in hashes.values():
        if len(v) > 1:
            add(RED, 'paket', 'kopya', 'bayt bayt aynı dosyalar: ' + ', '.join(v))
    sizes = {}
    for f in on_disk:
        sizes[os.path.splitext(f)[1][1:].lower()] = sizes.get(os.path.splitext(f)[1][1:].lower(), 0) + os.path.getsize(os.path.join(pack, f))
    for fmt, b in sizes.items():
        mb = b / 1048576
        if mb > size_mb * 1.6:
            add(RED, 'paket', 'boyut', f'{fmt}: {mb:.2f} MB (sınır {size_mb * 1.6:.1f} MB)')
        elif mb > size_mb:
            add(YELLOW, 'paket', 'boyut', f'{fmt}: {mb:.2f} MB (hedef <= {size_mb:.1f} MB)')

    reds = [f for f in findings if f['level'] == RED]; yellows = [f for f in findings if f['level'] == YELLOW]
    verdict = RED if reds else YELLOW if yellows else 'yesil'
    report = dict(tool='ses-denetim', built=so.now(), pack=os.path.abspath(pack), manifest=bool(man), formats=fmts, verdict=verdict,
                  counts=dict(events=len(events), music=len(music), files=len(files), red=len(reds), yellow=len(yellows)),
                  sizes={k: v for k, v in sizes.items()}, thresholds=THR, findings=findings, events=ev_rows, files=files,
                  listened=False, note='Measured only. Nobody has listened to these files.')
    os.makedirs(out, exist_ok=True)
    so.save_json(os.path.join(out, 'ses-denetim.json'), report)
    pages = []
    if make_sheet and cells:
        try:
            pages = sheet(cells, os.path.join(out, 'ses-denetim'), os.path.basename(os.path.abspath(pack)) + ' / ' + (main_fmt or 'dosya'))
        except Exception as err:
            print('kontrol sayfası çizilemedi:', str(err)[:120])
    write_md(report, out, pages)
    write_listen(report, pack, out, events, music, fmts)
    if not quiet:
        print_summary(report, out, pages)
    return report


def write_md(rep, out, pages):
    c = rep['counts']; L = []
    L.append(f"# Ses denetimi: {os.path.basename(rep['pack'])}")
    L.append('')
    L.append(f"**Sonuç: {ICON[rep['verdict']]}** · {c['events']} olay, {c['music']} müzik, {c['files']} dosya · kırmızı {c['red']}, sarı {c['yellow']} · "
             + ', '.join(f"{k} {v / 1024:.0f} KB" for k, v in rep['sizes'].items()))
    L.append('')
    L.append('> Bu rapor **ölçümdür**; sesin güzel olup olmadığını söyleyemez. **Bu dosyaları kimse kulakla dinlemedi.** Dinlemek için aynı klasördeki `dinle.html`.')
    L.append('')
    for level, title in ((RED, 'Kırmızı (paketlenemez)'), (YELLOW, 'Sarı (bak, gerekçesini yaz)')):
        fs = [f for f in rep['findings'] if f['level'] == level]
        L.append(f'## {title}: {len(fs)}')
        L += [f"- `{f['scope']}` · {f['text']}" for f in fs] or ['- yok']
        L.append('')
    L.append('## Olaylar')
    L.append('| Olay | Rol | Çekim | Süre sn | Seviye dB (hedef) | Çekim farkı dB | En benzer iki çekim | <150 Hz | 150-300 Hz | 2 kHz üstü | Merkez Hz |')
    L.append('|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
    for n, r in rep['events'].items():
        if not r.get('takes'):
            L.append(f"| {n} | {r['role']} | 0 | | | | | | | | {'takma ad: ' + str(r.get('alias')) if r.get('alias') else ''} |"); continue
        pc = lambda k: f"%{r[k] * 100:.1f}" if k in r else ''
        L.append(f"| {n} | {r['role']} | {r['takes']} | {r.get('dur', '')} | {r.get('loud', '')} ({r.get('target', '')}) | {r.get('levelSpread', '')} | {r.get('maxSimilarity', '')} | {pc('low')} | {pc('body')} | {pc('high')} | {r.get('centroid', '')} |")
    L.append('')
    t = rep['thresholds']
    L.append('## Eşikler')
    L.append(f"- Gerçek tepe: sarı > {t['peak_yellow']} dBFS, kırmızı > {t['peak_red']} dBFS (master tavanı -2).")
    L.append(f"- Aynı çekim: log-mel benzerliği > {t['same_take']} kırmızı, > {t['alike']} sarı. Sık olaylarda en az {t['min_takes']} çekim.")
    L.append(f"- Gövde (win / big / multiplier): 150-300 Hz payı < %{t['body_red'] * 100:.1f} kırmızı, < %{t['body_yellow'] * 100:.0f} sarı.")
    L.append(f"- Telefon: tek atış bir sesin enerjisinin %{t['sub_red'] * 100:.0f}'ından fazlası 150 Hz altındaysa kırmızı, %{t['sub_yellow'] * 100:.0f}'inden fazlası sarı.")
    L.append(f"- Gecikme: vuruş (zarfın tepeye 12 dB yaklaştığı an) ui'de {t['late'][0] * 1000:.0f} ms'den sonra sarı, {t['late'][1] * 1000:.0f} ms'den sonra kırmızı; reel / land / multiplier {t['late_tight'][0] * 1000:.0f} / {t['late_tight'][1] * 1000:.0f} ms.")
    L.append(f"- Seviye: rol hedefinden {t['level_off'][0]:.0f} dB sapma sarı, {t['level_off'][1]:.0f} dB kırmızı; çekimler arası {t['level_spread'][0]:.0f} / {t['level_spread'][1]:.0f} dB.")
    L.append(f"- Döngü dikişi (sarı, kırmızı): örnek sıçraması {t['seam_step']} (yakındaki en büyük örnek adımının katı), seviye basamağı {t['seam_level'][0][0]:.0f} / {t['seam_level'][1][0]:.0f} dB (ve döngünün kendi basamaklarının {t['seam_level'][0][1]} / {t['seam_level'][1][1]} katı), spektral fark {t['seam_spec']}.")
    if pages:
        L.append('')
        L.append('## Kontrol sayfaları')
        L += [f'![{os.path.basename(p)}]({os.path.basename(p)})' for p in pages]
    with open(os.path.join(out, 'ses-denetim.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(L) + '\n')


def write_listen(rep, pack, out, events, music, fmts):
    rel = os.path.relpath(pack, out).replace('\\', '/')
    fmt = 'mp3' if 'mp3' in fmts else fmts[0]
    o = ['<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
         f'<title>{html.escape(os.path.basename(rep["pack"]))} - sesleri dinle</title><style>',
         'body{font:15px/1.4 system-ui,sans-serif;background:#16121c;color:#eee;margin:0;padding:16px;max-width:960px}h1{font-size:20px;margin:0 0 4px}',
         'section{border-top:1px solid #3a3046;padding:8px 0}h2{font-size:15px;margin:0 0 4px;color:#f3cf7e}small{color:#9a90a8}',
         'button{font:inherit;background:#2a2234;color:#eee;border:1px solid #5a4a6a;border-radius:6px;padding:5px 10px;margin:3px 6px 3px 0;cursor:pointer}',
         'button.on{background:#f3cf7e;color:#16121c}.k{color:#ff8a8a}.s{color:#f0c850}span.i{color:#9a90a8;font-size:12px;margin-right:10px}</style></head><body>',
         f'<h1>{html.escape(os.path.basename(rep["pack"]))}: her ses, her çekim</h1>',
         '<p><small>Bir düğmeye basın; aynı düğme durdurur. Kırmızı / sarı satırlar ölçümün bulduğu sorunlar. Aynı olayın çekimleri birbirine benzemeli ama aynı olmamalı. <b>Henüz kimse dinlemedi.</b></small></p>']
    for name, e in list(events.items()) + [('music:' + t, v) for t, v in music.items()]:
        if not e['files']:
            continue
        o.append(f'<section><h2>{html.escape(name)} <small>{e["role"]}</small></h2>')
        for stem in e['files']:
            fn = os.path.basename(path_of(pack, stem, fmt)); r = rep['files'].get(fn, {})
            info = f"{r.get('dur', 0):.2f} sn, {r.get('loud', 0):.0f} dB" if r and not r.get('empty') else ''
            o.append(f'<button data-f="{html.escape(fn)}">&#9654; {html.escape(fn)}</button><span class="i">{info}</span>')
            for f in r.get('findings', []):
                o.append(f'<span class="{"k" if f["level"] == RED else "s"}">{html.escape(f["text"])}</span> ')
        for f in rep['findings']:
            if f['scope'] == name:
                o.append(f'<div class="{"k" if f["level"] == RED else "s"}">{html.escape(f["text"])}</div>')
        o.append('</section>')
    o.append('<script>let cur=null,btn=null;document.addEventListener("click",ev=>{const b=ev.target.closest("button[data-f]");if(!b)return;'
             'if(cur){cur.pause();btn.classList.remove("on");if(btn===b){cur=null;btn=null;return;}}'
             f'cur=new Audio("{rel}/"+b.dataset.f);btn=b;b.classList.add("on");cur.onended=()=>{{b.classList.remove("on");cur=null;btn=null;}};cur.play();}});</script></body></html>')
    with open(os.path.join(out, 'dinle.html'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(o) + '\n')


def print_summary(rep, out, pages):
    c = rep['counts']
    print(f"SES DENETIMI  {os.path.basename(rep['pack'])}: {ICON[rep['verdict']]}   olay {c['events']}, dosya {c['files']}, kirmizi {c['red']}, sari {c['yellow']}, "
          + ', '.join(f"{k} {v / 1024:.0f} KB" for k, v in rep['sizes'].items()))
    for level in (RED, YELLOW):
        for f in rep['findings']:
            if f['level'] == level:
                print(f"  [{ICON[level]:7s}] {f['scope']}: {f['text']}")
    print(f"  rapor: {os.path.join(out, 'ses-denetim.md')}" + (f"  kontrol sayfasi: {pages[0]}" if pages else ''))
    print('  NOT: yalnizca olcum; bu dosyalari kimse kulakla dinlemedi.')


def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    a = sys.argv[1:]
    val = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    pos = [x for i, x in enumerate(a) if not x.startswith('--') and not (i and a[i - 1] in ('--cikti', '--rol', '--boyut-mb'))]
    if not pos:
        sys.exit(__doc__)
    pack = pos[0]
    out = val('--cikti', os.path.join(pack, 'denetim'))
    rep = audit(pack, out, role_default=val('--rol', 'win'), size_mb=float(val('--boyut-mb', 3.0)), make_sheet='--sayfa-yok' not in a)
    sys.exit(1 if rep['verdict'] == RED else 0)


if __name__ == '__main__':
    main()
