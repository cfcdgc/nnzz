"""Tarantula Overture copy (4 Dec 2026): one change, a music track may set "minLoop" (s) so the loop search keeps longer loops.
ses-master.py — masters raw generations into a shippable sound pack and writes the manifest ses.js reads (kits/ses).
Generalised from UndertakersToll/tools/master-sfx.py (25 Nov 2026): role table shared with the audit (ses_ortak.ROLES),
one sample rate (48 kHz), webm (Opus) + mp3 output, DC removal, per-role low cut, and a body layer mixed under thin
win sounds. The prompt file is the same JSON ses-uret.js generates from.

    python araclar/ses-master.py --istem <istem.json> --cikti <pack dir> [--ham <raw dir>] [options] [event ...]
      --ham <dir>      raw generations (default: <istem dir>/ham): <event>.mp3, <event>_2.mp3, ...; music in <ham>/muzik/
      --muzik [iz ...] master the music tracks instead of the effects (<ham>/muzik/music_<track>.mp3 + .json); with track
                       names (base bonus hidden ...) only those are mastered again, the others are left as they are
      --manifest       only rewrite manifest.json from the prompt file and the last master (no audio is touched)
      --govde-yok      never mix a body layer in (default: win / big / multiplier takes with < 4 % of their energy in
                       150-300 Hz get one; an event's "govde": 0 switches it off, a number sets its amount, default 0.35)
      event ...        only these events (the others keep their files)
  meta      <istem dir>/master-meta.json is kept from run to run (music tracks too) and saved after every event, so a run that
            is cut off keeps what it did; rebuild the manifest with --manifest. A full run removes takes no event owns any more.
  names     an event called <other event>_<number> is refused (run_win_4 would be run_win's 4th take): rename it.

  one-shot  DC off, low cut by role, start ON THE HIT for sounds that answer a press or a landing (ui, reel, land,
            multiplier: where the envelope first comes within 12-14 dB of its peak, whatever the generator put before it
            is cut; win -30 dB, big / voice -40 dB keep their swell; "onset" per event), tail cut where it has died (-48 dB),
            short fades (1-2 ms in, 15 ms out, longer when it still rings at the cut); stereo kept only when the take
            really is stereo; every take of an event brought to ONE loudness (K-weighted, loudest 0.2 s; the event's "db"
            or its role's); takes shorter than 0.2 s are padded with silence (short MP3s do not decode everywhere).
  body      thin win sounds get a synthesised low layer at each onset of the take: a 95 -> 62 Hz thump and a 260 -> 165 Hz
            overtone (what a phone speaker can play); tonal takes get a sub-harmonic of their own pitch instead.
  loop      the seam is measured and, only if it steps, the end is crossfaded into the start; written as
            [last 0.25 s][loop][first 0.25 s] with loop points in the manifest, so a decoder's delay never opens a gap.
  music     a loop of whole bars at the asked tempo and metre, the tail crossfaded into the head, -16 dB K-weighted mean.
  gate      a raw take is REJECTED (moved to <ham>/ret/, so ses-uret.js makes it again) when it is too faint (peak under
            -30 dBFS, or more than +20 dB of gain needed after the low cut: the generator returned next to nothing), when
            more than 90 % of its energy sits under 150 Hz (a phone speaker plays nothing of it), or when it is outside
            the brand character of the prompt file (meta.character[role]: centroid range, maxHigh = share above 8 kHz,
            maxSub = share under 150 Hz, maxTone = share at one frequency: a beep instead of a recorded object). --ret-yok keeps rejected files where they are.
  levels    plain gain: the gain that reaches the target. A peaky take that cannot reach it under the -2 dBFS ceiling
            goes through a clean look-ahead limiter (no waveshaping; at most 9 dB for ui, 3-6 dB for other roles); a take
            that still is more than 3.5 dB short after that is rejected as a bare spike ("peaky": true keeps it).
  check     every file is encoded, decoded again and measured: true peak at most -2 dBFS (else re-encoded lower).
Then run:  python araclar/ses-denetim.py <pack dir>      Needs numpy, scipy and ffmpeg on the PATH (without ffmpeg: WAV in, WAV out)."""
import sys, os, glob
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ses_ortak as so                                                    # noqa: E402
from ses_ortak import SR, lin, db                                         # noqa: E402

ROLL = 0.25
MIN_FILE = 0.2
FAINT_DB = -30.0                # raw peak under this: the generator returned next to nothing
MAX_GAIN = 20.0                 # more gain than this after the low cut: the same
SUB_ONLY = 0.90                 # share under 150 Hz above this: inaudible on a phone speaker
LIMIT_DB = {'ui': 9.0, 'reel': 6.0, 'land': 6.0, 'win': 4.0, 'multiplier': 4.0, 'big': 3.0, 'voice': 3.0}
PEAKY_DB = 3.5                  # still this far under the level after the limiter: one spike and nothing else
BODY_NEED = 0.04
ENGINE_KEYS = ['cap', 'gap', 'cool', 'group', 'pitch', 'spreadDb', 'prio', 'duck', 'send', 'body', 'late', 'series', 'turbo', 'alias', 'tonal', 'maxDur', 'need']
LOGF = None


def log(*a):
    s = ' '.join(str(v) for v in a)
    print(s, flush=True)
    if LOGF:
        LOGF.write(s + '\n')


def wrap_loop(body, roll=ROLL):
    r = min(int(roll * SR), len(body))
    return np.concatenate([body[-r:], body, body[:r]]), r / SR, (r + len(body)) / SR


def crossfade_loop(x, xf):
    f = max(8, min(int(xf * SR), len(x) // 3))
    t = np.linspace(0, np.pi / 2, f)[:, None]
    return np.concatenate([x[:f] * np.sin(t) + x[-f:] * np.cos(t), x[f:-f]])


def plain_gain(y, target, measure):
    want = target - measure(y)
    room = (so.CEIL_DB - 0.2) - so.true_peak_db(y)
    return min(want, room), want - min(want, room)


def limiter(z, ceil_db, look=0.0015, release=0.02):
    """Clean look-ahead peak limiter: a smooth gain curve that is down before every peak arrives; nothing is clipped."""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    c = lin(ceil_db); pk = np.abs(z).max(axis=1)
    need = np.minimum(1.0, c / np.maximum(pk, 1e-9))
    L = max(2, int(look * SR))
    g = minimum_filter1d(need, size=2 * L + 1, mode='nearest')
    a = float(np.exp(-1 / (release * SR))); cur = 1.0; out = np.empty_like(g)
    for i, v in enumerate(g):                                           # down at once, back up slowly
        cur = v if v < cur else a * cur + (1 - a) * v
        out[i] = cur
    return z * uniform_filter1d(out, size=L, mode='nearest')[:, None]


def judge_raw(y, goal, role, char):
    """Why a trimmed one-shot must not ship (None: it may). Measured, not heard."""
    sh, cen = so.band_shares(y.mean(axis=1))
    need = goal - so.loud_window(y)
    if need > MAX_GAIN:
        return f'too faint after the low cut (needs +{need:.0f} dB)'
    if sh[0] > SUB_ONLY:
        return f'sub only: {sh[0] * 100:.0f}% of the energy under 150 Hz (a phone speaker plays nothing)'
    if char:
        lo, hi = char.get('centroid', [0, 1e9])
        if not (lo <= cen <= hi):
            return f'off brand: centroid {cen:.0f} Hz outside {lo}-{hi} Hz'
        if sh[4] > char.get('maxHigh', 1):
            return f'off brand: {sh[4] * 100:.0f}% of the energy above 8 kHz (limit {char["maxHigh"] * 100:.0f}%)'
        if sh[0] > char.get('maxSub', 1):
            return f'off brand: {sh[0] * 100:.0f}% of the energy under 150 Hz (limit {char["maxSub"] * 100:.0f}%)'
        tone = so.tone_share(y.mean(axis=1))
        if tone > char.get('maxTone', 1):
            return f'off brand: a pure tone ({tone * 100:.0f}% of the energy at one frequency; limit {char["maxTone"] * 100:.0f}%)'
    return None


def ship(y, path, kbps, ch):
    """Encode, decode again, measure; turn down and encode again while the true peak is above the ceiling."""
    post = 0.0
    for _ in range(5):
        so.encode(y * lin(post), path, kbps, ch)
        real = path if (so.FFMPEG or path.endswith('.wav')) else os.path.splitext(path)[0] + '.wav'
        dec = so.decode(real)
        if ch == 1:
            dec = dec[:, :1]
        tp = so.true_peak_db(dec)
        if tp <= so.CEIL_DB + 0.005:
            break
        post -= (tp - so.CEIL_DB) + 0.15
    return dec, tp, post, real


def trim_oneshot(x, max_dur, notes, onset_db=-40.0):
    mag = np.abs(x).max(axis=1); pk = mag.max() + 1e-12
    b1 = int(0.001 * SR); e1 = so.envelope(x, 0.001); epk = e1.max() + 1e-12
    on = np.nonzero(e1 > epk * lin(onset_db))[0]
    j = int(on[0]) if len(on) else 0
    foot = max(0, j - 12)                                                # back down the attack to its foot, 12 ms at most
    while j > foot and e1[j - 1] > epk * lin(onset_db - 22):
        j -= 1
    start = max(0, j * b1 - int(0.002 * SR))
    first = np.nonzero(mag > pk * lin(-40))[0]
    if len(first) and start - first[0] > 0.02 * SR:
        notes.append(f'{(start - first[0]) / SR * 1000:.0f} ms before the hit cut')
    blk = int(0.005 * SR); env = so.envelope(x[start:], 0.005)
    alive = np.nonzero(20 * np.log10(env / pk + 1e-9) > -48)[0]
    while len(alive) > 1:                                                # a click at the very end (the generator cut the file mid-wave) is not a tail
        j = len(alive) - 1
        while j > 0 and alive[j] - alive[j - 1] == 1:
            j -= 1
        if j > 0 and (len(alive) - j) * 0.005 <= 0.03 and (alive[j] - alive[j - 1]) * 0.005 >= 0.08:
            alive = alive[:j]
            if 'end click dropped' not in notes:
                notes.append('end click dropped')
        else:
            break
    end = min(len(x), start + ((alive[-1] + 1) * blk if len(alive) else len(x) - start) + int(0.03 * SR))
    cap = int(max_dur * SR)
    if end - start > cap:
        end = start + cap; notes.append('cut to max length')
    y = x[start:end]
    tail = so.envelope(y[-int(0.02 * SR):], 0.005).mean() if len(y) > int(0.03 * SR) else 0
    ringing = 20 * np.log10(tail / pk + 1e-9) > -30
    if ringing:
        notes.append('ringing at the cut, faded')
    return so.fade(y, 0.001 if start == 0 else 0.002, min(0.08, 0.25 * len(y) / SR) if ringing else 0.015)


# ---------------------------------------------------------------- body under thin wins
def body_layer(y, tonal):
    """The low layer for one take (mono, same length, peak-normalised), and what it is made of."""
    n = len(y); t = np.arange(n) / SR; m = y.mean(axis=1)
    layer = np.zeros(n); kind = 'thump'
    for t0, strength in so.onsets(y, 6):
        i0 = int(t0 * SR); tt = t[:n - i0]
        dur = float(np.clip((n - i0) / SR * 0.7, 0.16, 0.5))
        att = np.minimum(1.0, tt / 0.004)
        thump = np.sin(2 * np.pi * np.cumsum(62 + 33 * np.exp(-tt / 0.05)) / SR) * np.exp(-tt / (dur / 3.2))
        ph = 2 * np.pi * np.cumsum(165 + 95 * np.exp(-tt / 0.045)) / SR
        over = (np.sin(ph) + 0.25 * np.sin(2 * ph)) * np.exp(-tt / (dur / 4.5))
        layer[i0:] += strength * att * (0.8 * thump + 1.0 * over)
    if tonal and n > 4096:
        # a pitched take: its own note one or two octaves down, following the take's envelope
        spec = np.abs(np.fft.rfft(m * np.hanning(n))); f = np.fft.rfftfreq(n, 1 / SR)
        band = (f > 250) & (f < 2400)
        if band.any() and spec[band].max() > 0:
            f0 = float(f[band][np.argmax(spec[band])]); sub = f0
            while sub > 300:
                sub /= 2
            if sub >= 150:
                env = np.repeat(so.envelope(y, 0.01), int(0.01 * SR))[:n]; env = np.concatenate([env, np.zeros(n - len(env))])
                from scipy import signal
                env = signal.sosfiltfilt(signal.butter(2, 30, 'lowpass', fs=SR, output='sos'), env)
                layer = layer * 0.5 + np.sin(2 * np.pi * sub * t) * env / (env.max() + 1e-12); kind = f'sub-harmonic {sub:.0f} Hz + thump'
    pk = np.abs(layer).max()
    return (layer / pk if pk > 0 else layer), kind


def add_body(y, amount, tonal, notes):
    """Mix the layer in at `amount` of the take's level, more if the 150-300 Hz share still is under BODY_NEED."""
    m = y.mean(axis=1); before = so.band_shares(m)[0][1]
    layer, kind = body_layer(y, tonal)
    w = int(0.2 * SR)
    ref = np.sqrt(np.convolve(m ** 2, np.ones(min(w, len(m))) / min(w, len(m)), 'valid').max())
    lay = np.sqrt(np.convolve(layer ** 2, np.ones(min(w, len(m))) / min(w, len(m)), 'valid').max()) + 1e-12
    g = amount * ref / lay
    for _ in range(6):
        z = y + (layer * g)[:, None]
        after = so.band_shares(z.mean(axis=1))[0][1]
        if after >= BODY_NEED * 1.25:
            break
        g *= 1.35
    notes.append(f'body ({kind}) mixed in: 150-300 Hz {before * 100:.1f}% -> {after * 100:.1f}%')
    return z, before, after


# ---------------------------------------------------------------- sound effects
def take_clashes(events):
    """event names that read as another event's take: `run_win_4` next to `run_win` (both would write run_win_4.mp3)"""
    out = []
    for n in events:
        head, _, tail = n.rpartition('_')
        if head and tail.isdigit() and head in events:
            out.append((n, head))
    return out


def split_take(stem, events):
    if stem in events:
        return stem, 1
    head, _, tail = stem.rpartition('_')
    if tail.isdigit() and head in events and int(tail) >= 2:
        return head, int(tail)
    return None, 0


def master_sfx(P, raw_dir, out_dir, meta_path, only, no_body, keep_rejected=False):
    META, EV = P.get('meta', {}), P['events']
    fmts = META.get('formats') or (['webm', 'mp3'] if so.FFMPEG else ['wav'])
    for a in only:
        if a not in EV:
            sys.exit('unknown event: ' + a)
    clash = take_clashes(EV)
    if clash:
        sys.exit('event names that read as takes of another event (their files would overwrite each other): ' + ', '.join(f'{a} <-> {b} take {a.rpartition("_")[2]}' for a, b in clash) + '. Rename them (e.g. run_win_four).')
    raws = {}
    for f in sorted(glob.glob(os.path.join(raw_dir, '*.*'))):
        stem, ext = os.path.splitext(os.path.basename(f))
        if ext.lower() not in so.EXT_AUDIO:
            continue
        name, k = split_take(stem, EV)
        if not name:
            log(f'note: raw file {os.path.basename(f)} is not an event of the prompt file, skipped'); continue
        raws.setdefault(name, []).append((k, f))
    # The meta starts from the last one in every run (music `tracks` and `rejected` included) and is saved after EVERY event:
    # an event's old entries go only when that event is written anew, so a run cut off halfway leaves a meta that matches the
    # folder (events done: new takes; events not reached: their old takes, still on disk) and --manifest can rebuild from it.
    meta = so.load_json(meta_path, {}) or {}
    meta['files'] = dict(meta.get('files') or {})
    meta['rejected'] = list(meta.get('rejected') or [])
    names = [n for n in EV if (not only or n in only)]
    order = list(EV)

    def save():
        meta['files'] = {k: meta['files'][k] for k in sorted(meta['files'], key=lambda k: (order.index(meta['files'][k]['event']) if meta['files'][k]['event'] in EV else len(order), meta['files'][k]['take'], k))}
        so.save_json(meta_path, meta)

    def reject(f, name, k, why):
        log(f'{os.path.basename(f):24s} REJECTED: {why}')
        rec = dict(t=so.now(), event=name, take=k, raw=os.path.basename(f), why=why)
        if not keep_rejected:
            dst = os.path.join(raw_dir, 'ret'); os.makedirs(dst, exist_ok=True)
            stem, ext = os.path.splitext(os.path.basename(f)); n = 1
            while os.path.exists(os.path.join(dst, f'{stem}__{n}{ext}')):   # never over an earlier reject
                n += 1
            rec['moved'] = f'{stem}__{n}{ext}'
            os.replace(f, os.path.join(dst, rec['moved']))
        meta['rejected'].append(rec)

    log(f'{"file":24s} {"dur":>5s} {"ch":>2s} {"loud":>6s} {"goal":>5s} {"tp":>6s} {"gain":>6s} {"<150":>5s} {"body":>5s}  notes')
    bad = 0
    for name in names:
        for fn in [fn for fn, v in list(meta['files'].items()) if v['event'] == name]:
            del meta['files'][fn]
        for f in glob.glob(os.path.join(out_dir, name + '*.*')):         # the event is written anew: its old takes go (also when it now has fewer)
            stem, ext = os.path.splitext(os.path.basename(f))
            if ext.lower() in so.EXT_AUDIO and split_take(stem, {name: 1})[0] == name:
                os.remove(f)
        save()                                                           # the old takes are gone: so is their record
        if name not in raws:
            continue
        e = EV[name]; role = e['role']; rc = dict(so.ROLES.get(role, so.ROLES['win'])); rc.update((META.get('roles') or {}).get(role, {}))
        is_loop = bool(e.get('loop')) or role == 'ambience'
        goal = e.get('db', rc['db']); i = 0
        for k, f in sorted(raws[name]):
            x = so.decode(f); notes = []
            if db(np.abs(x).max()) <= FAINT_DB:
                reject(f, name, k, f'too faint (peak {db(np.abs(x).max()):.0f} dBFS)'); continue
            ch = rc['ch'] if so.side_db(x) > -28 else 1
            if ch == 1:
                x = x.mean(axis=1, keepdims=True)
            x = so.highpass(x - x.mean(axis=0, keepdims=True), e.get('hp', rc['hp']))
            lp = None; body = None
            if is_loop:
                s = so.seam_measure(x)
                if s['step'] > 2 or abs(s['level']) > max(3, 1.5 * s['levelRef']) or s['spec'] > 1.5:
                    x = crossfade_loop(x, 0.25); notes.append(f'seam step {s["step"]:.1f} level {s["level"]:+.1f} spec {s["spec"]:.1f} -> crossfaded')
                g, short = plain_gain(x, goal, so.loud_mean)
                y, ls, le = wrap_loop(x * lin(g)); lp = [round(ls, 5), round(le, 5)]
            else:
                y = trim_oneshot(x, e.get('maxDur', rc['maxDur']), notes, e.get('onset', so.ONSET_DB.get(role, -40.0)))
                why = judge_raw(y, goal, role, e.get('character', (META.get('character') or {}).get(role)))
                if why:
                    reject(f, name, k, why); continue
                amount = e.get('govde')
                if role in so.BODY_ROLES and not no_body and amount != 0 and so.band_shares(y.mean(axis=1))[0][1] < BODY_NEED:
                    y, b0, b1 = add_body(y, 0.35 if amount is None else float(amount), bool(e.get('tonal') or e.get('series')), notes); body = [round(b0, 4), round(b1, 4)]
                g, short = plain_gain(y, goal, so.loud_window)
                most = e.get('lim', LIMIT_DB.get(role, 3.0)); lim = 0.0
                if short > 0.5 and most > 0:                              # a peaky take: lift it into the limiter until it reaches the level
                    y0, drive = y, min(short, most)
                    while True:
                        y = limiter(y0 * lin(g + drive), so.CEIL_DB - 0.3)
                        g2, short = plain_gain(y, goal, so.loud_window)
                        if short <= 0.5 or drive >= most - 0.01:
                            break
                        drive = min(most, drive + max(1.0, short))
                    y = y * lin(g2); lim = drive; g += drive + g2; notes.append(f'limited {drive:.1f} dB')
                else:
                    y = y * lin(g)
                if short > PEAKY_DB and not e.get('peaky'):
                    reject(f, name, k, f'too peaky: {short:.1f} dB under the level even after {lim:.0f} dB of limiting (a spike with no body)'); continue
                if len(y) < MIN_FILE * SR:
                    y = np.concatenate([y, np.zeros((int(MIN_FILE * SR) - len(y), y.shape[1]))])
            if short > 0.5:
                notes.append(f'{short:.1f} dB under the goal (peak bound)')
            i += 1
            stem = name + ('' if i == 1 else '_' + str(i)); rec = None
            for fi, fmt in enumerate(fmts):
                path = os.path.join(out_dir, stem + '.' + fmt)
                kb = rc['kbps'][0 if fmt in ('webm', 'ogg') else 1]
                kb = kb if ch == 2 else min(64, kb)
                dec, tp, post, real = ship(y, path, kb, ch)
                got = so.loud_mean(dec[int(lp[0] * SR):int(lp[1] * SR)]) if lp else so.loud_window(dec)
                if tp > so.CEIL_DB + 0.05:
                    notes.append(f'{fmt}: PEAK ABOVE CEILING'); bad += 1
                sh = so.band_shares(dec.mean(axis=1))[0]
                one = dict(event=name, take=i, raw=os.path.basename(f), fmt=fmt, dur=round(len(dec) / SR, 4), ch=ch, kbps=kb, bytes=os.path.getsize(real), sha256=so.sha256(real),
                           loud=round(got, 2), goal=goal, truePeak=round(tp, 2), gain=round(g + post, 2), loop=lp, low=round(sh[0], 4), body=round(sh[1], 4), bodyMix=body, notes=notes)
                meta['files'][os.path.basename(real)] = one
                if fi == 0:
                    rec = one
            log(f'{stem:24s} {rec["dur"]:5.2f} {ch:2d} {rec["loud"]:6.1f} {goal:5.1f} {rec["truePeak"]:6.2f} {rec["gain"]:6.1f} {rec["low"] * 100:5.1f} {rec["body"] * 100:5.1f}  {"; ".join(notes)}')
        save()                                                           # after every event: a cut-off run keeps what it did
    if not only:                                                         # a full run owns the folder: events no longer in the prompt file and takes that no longer exist go
        for fn in [fn for fn, v in meta['files'].items() if v['event'] not in EV]:
            del meta['files'][fn]
        for f in glob.glob(os.path.join(out_dir, '*.*')):
            b = os.path.basename(f)
            if os.path.splitext(b)[1].lower() in so.EXT_AUDIO and b not in meta['files'] and not b.startswith('music_'):
                os.remove(f); log('removed stale', b)
    save()
    by_fmt = {}
    for k, v in meta['files'].items():
        by_fmt[v['fmt']] = by_fmt.get(v['fmt'], 0) + v['bytes']
    log(f'{len(meta["files"])} files: ' + ', '.join(f'{k} {v / 1024:.0f} KB' for k, v in by_fmt.items()) + f'; rejected so far {len(meta["rejected"])}')
    return bad


# ---------------------------------------------------------------- music
def onset_env(m, hop=512):
    n = len(m) // hop
    e = np.sqrt((m[:n * hop] ** 2).reshape(n, hop).mean(axis=1))
    return np.maximum(np.diff(np.log1p(1000 * e), prepend=0.0), 0)


def spec_frames(m, a, secs, n=2048, hop=1024):
    seg = m[a:a + int(secs * SR)]
    cnt = max(1, 1 + (len(seg) - n) // hop)
    idx = np.arange(n)[None, :] + hop * np.arange(cnt)[:, None]
    idx = np.minimum(idx, len(seg) - 1)
    s = np.log1p(np.abs(np.fft.rfft(seg[idx] * np.hanning(n), axis=1))[:, :400])
    return s / (np.linalg.norm(s, axis=1, keepdims=True) + 1e-12)


def music_loop(x, bpm, beats, max_loop, notes, min_loop=0.0):
    """A loop of whole bars: start on the first loud onset, try every length of bars (tempo +-2 %) up to max_loop s;
    among the lengths whose start and end sound nearly as alike as the best one (within 0.03), keep the longest."""
    m = x.mean(axis=1)
    env = so.envelope(x, 0.05); med = np.median(env)
    a = 0
    while a < len(env) - 4 and env[a] < med * lin(-12):
        a += 1
    start = a * int(0.05 * SR)
    oe = onset_env(m[start:start + 3 * SR])
    if len(oe):
        start += int(np.argmax(oe[:max(1, int(0.6 * SR / 512))]) * 512)
    cands = []
    for tempo in np.linspace(bpm * 0.98, bpm * 1.02, 9):
        bar = beats * 60.0 / tempo
        maxbars = int(min((len(m) - start - 2.5 * SR) / SR, max_loop) / bar)
        for bars in range(max(4, int(0.55 * maxbars)), maxbars + 1):
            L = int(round(bars * bar * SR))
            A, B = spec_frames(m, start, 2.0), spec_frames(m, start + L, 2.0)
            k = min(len(A), len(B))
            cands.append((float((A[:k] * B[:k]).sum(axis=1).mean()), L, bars, tempo))
    if not cands:
        notes.append('too short for a bar loop, crossfaded as a whole')
        return crossfade_loop(x[start:], 1.0)
    if min_loop and any(c[1] >= min_loop * SR for c in cands):          # Tarantula copy: a track may ask for a longer loop
        cands = [c for c in cands if c[1] >= min_loop * SR]
    top = max(c[0] for c in cands)
    sim, L, bars, tempo = max([c for c in cands if c[0] >= top - 0.03], key=lambda c: (c[1], c[0]))
    notes.append(f'{bars} bars of {beats}/4 at {tempo:.1f} BPM ({L / SR:.1f} s), start {start / SR:.2f} s, similarity {sim:.3f} (best {top:.3f})')
    xf = int(0.12 * SR)
    body = x[start:start + L].copy()
    t = np.linspace(0, np.pi / 2, xf)[:, None]
    body[:xf] = body[:xf] * np.sin(t) + x[start + L:start + L + xf] * np.cos(t)   # what followed the end runs into the start
    return body


def master_music(P, raw_dir, out_dir, meta_path, only=None):
    META = P.get('meta', {}); fmts = META.get('formats') or (['webm', 'mp3'] if so.FFMPEG else ['wav'])
    mm = so.load_json(meta_path, {'files': {}})
    mm.setdefault('tracks', {})
    files = sorted(glob.glob(os.path.join(raw_dir, 'muzik', 'music_*.mp3')) + glob.glob(os.path.join(raw_dir, 'muzik', 'music_*.wav')))
    if not files:
        log('no raw music in ' + os.path.join(raw_dir, 'muzik') + ' (ses-uret.js --muzik makes it)')
    if only:                                                               # --muzik <track ...>: only the named tracks
        names = lambda f: os.path.splitext(os.path.basename(f))[0][len('music_'):]
        unknown = [t for t in only if t not in [names(f) for f in files]]
        if unknown:
            log('no raw music for: ' + ', '.join(unknown))
        files = [f for f in files if names(f) in only]
    rc = so.ROLES['music']
    for f in files:
        track = os.path.splitext(os.path.basename(f))[0][len('music_'):]
        info = so.load_json(os.path.splitext(f)[0] + '.json', {}) or {}
        info = dict((P.get('music') or {}).get(track, {}), **info)
        notes = []
        x = so.highpass(so.decode(f), rc['hp'])
        body = music_loop(x, float(info.get('bpm') or 120), int(info.get('beats') or 4), float(info.get('maxLoop') or 90), notes, float(info.get('minLoop') or 0))
        g, short = plain_gain(body, info.get('db', rc['db']), so.loud_mean)
        if short > 0.5:
            notes.append(f'{short:.1f} dB under the goal (peak bound)')
        y, ls, le = wrap_loop(body * lin(g))
        rec = None
        for fi, fmt in enumerate(fmts):
            path = os.path.join(out_dir, f'music_{track}.{fmt}')
            dec, tp, post, real = ship(y, path, rc['kbps'][0 if fmt in ('webm', 'ogg') else 1], 2)
            one = dict(file=f'music_{track}', fmt=fmt, raw=os.path.basename(f), bpm=info.get('bpm'), beats=info.get('beats'), loop=[round(ls, 5), round(le, 5)], dur=round(le - ls, 3),
                       gain=1.0, bytes=os.path.getsize(real), loud=round(so.loud_mean(dec[int(ls * SR):int(le * SR)]), 2), truePeak=round(tp, 2), seam=so.seam_measure(body), notes=notes)
            if fi == 0:
                rec = one
            mm['tracks'].setdefault(track, {})[fmt] = one
        mm['tracks'][track]['main'] = rec
        so.save_json(meta_path, mm)                                      # per track: a cut-off run keeps what it did
        log(f'music_{track:14s} loop {rec["dur"]:6.2f} s  loud {rec["loud"]:6.1f}  tp {rec["truePeak"]:6.2f}  {"; ".join(notes)}')
    so.save_json(meta_path, mm)


# ---------------------------------------------------------------- manifest
def build_manifest(P, out_dir, meta_path):
    META, EV = P.get('meta', {}), P['events']
    sm = so.load_json(meta_path, {'files': {}})
    fmts = META.get('formats') or (['webm', 'mp3'] if so.FFMPEG else ['wav'])
    main = fmts[0]; by = {}
    for fn, v in sm['files'].items():
        if v['fmt'] == main:
            by.setdefault(v['event'], []).append((v['take'], os.path.splitext(fn)[0], v))
    events, miss_ev, miss_takes = {}, [], {}
    for name, e in EV.items():
        takes = sorted(by.get(name, [])); role = e['role']; rc = so.ROLES.get(role, so.ROLES['win'])
        rec = {'role': role, 'files': [t[1] for t in takes],
               'dur': [round((t[2]['loop'][1] - t[2]['loop'][0]) if t[2]['loop'] else t[2]['dur'], 3) for t in takes],
               'vol': e.get('vol', 1), 'p': e.get('p', 2), 'db': e.get('db', rc['db'])}
        if takes and takes[0][2]['loop']:
            rec['loop'] = takes[0][2]['loop']
        for k in ENGINE_KEYS:
            if k in e:
                rec[k] = e[k]
        if 'body' not in e and any(t[2].get('bodyMix') for t in takes):
            rec['body'] = round(0.6 * {'win': 0.3, 'multiplier': 0.35, 'big': 0.85}.get(role, 0.3), 3)   # the file already carries a body: the engine's layer is turned down
        need = e.get('n', 1)
        if not takes and not e.get('alias'):
            miss_ev.append(name)
        elif len(takes) < need:
            miss_takes[name] = f'{len(takes)}/{need}'
        events[name] = rec
    music = {}
    for t, v in (sm.get('tracks') or {}).items():
        if v.get('main'):
            music[t] = {'file': v['main']['file'], 'loop': v['main']['loop'], 'dur': v['main']['dur'], 'gain': v['main'].get('gain', 1.0), 'bpm': v['main'].get('bpm'), 'beats': v['main'].get('beats')}
    for t, v in (P.get('music') or {}).items():
        if t not in music and v.get('alias'):
            music[t] = {'alias': v['alias']}
    man = {'format': 2, 'pack': META.get('pack'), 'brand': META.get('brand'), 'built': so.now(), 'formats': fmts, 'sampleRate': SR}
    for k in ('mix', 'room', 'roles', 'groups'):
        if META.get(k):
            man[k] = META[k]
    one = lambda o: __import__('json').dumps(o, ensure_ascii=False, separators=(',', ':'))
    lines = ['{'] + [f' {one(k)}:{one(v)},' for k, v in man.items()] + [' "events":{']
    names = list(events)
    lines += [f'  {one(n)}:{one(events[n])}' + (',' if i < len(names) - 1 else '') for i, n in enumerate(names)]
    lines += [' },', f' "music":{one(music)},', f' "missing":{one({"events": miss_ev, "takes": miss_takes})}', '}']
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, 'manifest.json'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(lines) + '\n')
    log(f'manifest: {len(events)} events ({len(events) - len(miss_ev)} with files or alias), {len(sm["files"])} files, {len([m for m in music.values() if "file" in m])} music tracks')
    if miss_ev:
        log('no file yet: ' + ', '.join(miss_ev))
    if miss_takes:
        log('takes short: ' + ', '.join(f'{k} {v}' for k, v in miss_takes.items()))


def main():
    global LOGF
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    a = sys.argv[1:]
    val = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    only = [x for i, x in enumerate(a) if not x.startswith('--') and not (i and a[i - 1] in ('--istem', '--cikti', '--ham'))]
    istem = val('--istem'); out = val('--cikti')
    if not istem or not out:
        sys.exit(__doc__)
    P = so.load_json(istem)
    src = os.path.dirname(os.path.abspath(istem))
    raw = val('--ham', os.path.join(src, 'ham'))
    meta_path = os.path.join(src, 'master-meta.json')
    if not so.FFMPEG:
        print('ffmpeg is not on the PATH: reading and writing WAV only')
    if '--manifest' not in a:
        LOGF = open(os.path.join(src, 'master-muzik.log' if '--muzik' in a else 'master.log'), 'a' if only else 'w', encoding='utf-8', newline='\n')
    bad = 0
    if '--manifest' in a:
        pass
    elif '--muzik' in a:
        master_music(P, raw, out, meta_path, only)
    else:
        try:
            bad = master_sfx(P, raw, out, meta_path, only, '--govde-yok' in a, '--ret-yok' in a)
        except (KeyboardInterrupt, Exception):                            # stopped halfway: the manifest still follows the meta saved so far
            log('stopped halfway: manifest rebuilt from the events finished so far')
            build_manifest(P, out, meta_path)
            raise
    build_manifest(P, out, meta_path)
    if bad:
        log(f'FAIL: {bad} files above the true-peak ceiling'); sys.exit(1)


if __name__ == '__main__':
    main()
