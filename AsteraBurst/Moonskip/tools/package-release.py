# Template game: adapted from asteraworks/UndertakersToll/tools/package-release.py (read and copied, never run there), 26 Nov 2026.
# Red gate = no package: every gate below must be green, otherwise the script stops BEFORE writing anything.
"""Build the upload folders and archives from verified local files. No third-party packages.
   python tools/package-release.py [--version 1.0.0] [--desktop] [--kuru]
     --version   release folder name (default: "surum" in tools/ayar.json -> release/v<version>/)
     --desktop   also copy the release to Desktop/<slug>-YUKLE
     --kuru      run every gate and list what would ship (and what is left out as unused), write nothing
     --sablon-dene  the template itself: --kuru without the three "real game" gates (shows the gates work on the template)
   Gates: math verified for this engine; full behaviour checks green on the real stage, newer than the game; the UI measured
   green at ten sizes for the installed kit copy; the proof pack green; the sound packs measured with no red and the game's
   own pack is not a placeholder; one brand only; index.html loads nothing that is missing.
   What ships: the files the game loaded during the full behaviour run (qa/checks/sunulan.json) plus the files those name
   (fonts in CSS, takes in a sound manifest, pictures in a skin), plus every folder listed in tools/ayar.json "pakete"
   (folders of game/ that ship whole, e.g. pictures the code builds by name: ["assets/sym", "assets/ui"]), never a dev
   file, a second brand or an unused asset.
   tools/ayar.json (all optional): "tanimlar": extra globs (from the game folder) of animation definitions the proof pack must
   be newer than (always searched: game/anim/**, game/assets/anim/**, game/assets/semboller/*.json, game/assets/maskot.json);
   "magaza": the store-art folder (default: store-art/ or store/, whichever exists); "pakete": see above."""
from pathlib import Path
import hashlib, json, os, re, shutil, sys, zipfile

ROOT = Path(__file__).resolve().parents[1]
GAME, QA = ROOT / 'game', ROOT / 'qa'
AYAR = json.loads((ROOT / 'tools/ayar.json').read_text(encoding='utf-8'))
args = sys.argv[1:]
VERSION = args[args.index('--version') + 1] if '--version' in args else AYAR.get('surum', '1.0.0')
DENE = '--sablon-dene' in args       # template only: skips the "real game" gates (slug, one brand, placeholder sound) and writes nothing
KURU = '--kuru' in args or DENE
OUT = ROOT / 'release' / ('v' + VERSION)
NAME = re.sub(r'[^A-Za-z0-9]+', '', AYAR.get('ad', 'Game')) or 'Game'


def anim_defs():
    """Animation definition files: game/anim/ and game/assets/ (template and real games), plus ayar.json "tanimlar" globs."""
    found = set()
    for pattern in ['game/anim/**/*.json', 'game/assets/anim/**/*.json', 'game/assets/semboller/*.json', 'game/assets/maskot.json'] + list(AYAR.get('tanimlar') or []):
        found.update(p for p in ROOT.glob(pattern) if p.is_file())
    return sorted(found)


def store_dir():
    """The store-art folder: ayar.json "magaza", else store-art/ or store/ (the first that exists)."""
    if AYAR.get('magaza'):
        return ROOT / AYAR['magaza']
    for name in ('store-art', 'store'):
        if (ROOT / name).is_dir():
            return ROOT / name
    return ROOT / 'store-art'


def digest(p):
    h = hashlib.sha256()
    with p.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def require(condition, message):
    if not condition:
        raise SystemExit('REFUSED: ' + message)


def load(p):
    try:
        return json.loads(p.read_text(encoding='utf-8'))
    except Exception:
        return None


def dev_only(rel):
    """Files of game/ that never ship: a second brand's UI (template only), dev pages, notes."""
    parts = rel.parts
    return bool(re.match(r'^ui-[a-z0-9]+$', parts[0])) or parts[0] == 'dev' or rel.suffix.lower() == '.md'


# ---------- one brand, a real game ----------
if DENE:
    print('WARNING --sablon-dene: the gates "not the template", "one brand" and "no placeholder sound" are skipped; nothing is written.')
require(DENE or AYAR.get('slug') != 'sablon-oyun', 'This is the template itself: copy it into a game folder first (OKU.md, step 1).')
require(DENE or not AYAR.get('ikinciMarka') and not [d for d in GAME.iterdir() if d.is_dir() and re.match(r'^ui-[a-z0-9]+$', d.name)],
        'A second brand is installed (template only): node tools/kit-kur.js ' + AYAR.get('marka', 'aw') + ' --ikinci yok')

# ---------- the math gate: math/verify.js writes math/validation.json for the current engine ----------
vfile = ROOT / 'math/validation.json'
validation = load(vfile)
require(validation is not None, 'No math verification found (math/validation.json): run node math/verify.js first.')
require(validation.get('passed') is True and validation.get('fullVerification') is True and not validation.get('errors'), 'Math verification did not pass: run node math/verify.js.')
require(validation.get('engineSha256') == digest(ROOT / 'engine.js'), 'Engine changed after the verification: rebuild the math and run node math/verify.js.')
require(digest(ROOT / 'engine.js') == digest(GAME / 'engine.js'), 'engine.js and game/engine.js differ.')
verified = vfile.stat().st_mtime
require(all(p.stat().st_mtime <= verified for p in (ROOT / 'publish').iterdir() if p.is_file()), 'Math files changed after the verification: run node math/verify.js.')

shipped_all = [p for p in GAME.rglob('*') if p.is_file() and not dev_only(p.relative_to(GAME))]
front_changed = max(p.stat().st_mtime for p in shipped_all)

# ---------- behaviour checks (full run, real stage, this brand, newer than the game) ----------
cfile = QA / 'checks/checks.json'
checks = load(cfile)
require(checks is not None, 'No behaviour checks found: run node tools/checks.js.')
meta = checks.pop('_meta', {})
require(meta.get('tam') is True and meta.get('stage') == 'real', 'The last behaviour run was not a full run on the real stage: node tools/checks.js')
require(meta.get('marka') == AYAR.get('marka'), 'Behaviour checks ran with another brand (' + str(meta.get('marka')) + ').')
fails = [k for k, v in checks.items() if v.get('pass') is not True]
require(not fails, 'Behaviour checks have not all passed: ' + ', '.join(fails)[:300])
require(len(checks) >= 60, 'Behaviour checks incomplete (fewer than 60 results).')
require(cfile.stat().st_mtime >= front_changed, 'The game changed after the last behaviour checks: run node tools/checks.js again.')
served = load(QA / 'checks/sunulan.json')
require(isinstance(served, list) and served, 'No list of loaded files (qa/checks/sunulan.json): run the full node tools/checks.js.')

# ---------- the UI at ten sizes, for the installed copy of the kit ----------
ofile = QA / 'ui-olcum' / AYAR['marka'] / 'olcum.json'
olcum = load(ofile)
require(olcum is not None, 'No UI measurement for ' + AYAR['marka'] + ': run node tools/ui-olcum.js')
require(olcum.get('gecti') is True and olcum.get('tam') is True, 'UI measurement not green at all ten sizes: ' + str(QA / 'ui-olcum' / AYAR['marka'] / 'ozet.txt'))
require(olcum.get('surumSha') == digest(GAME / 'ui/SURUM.json'), 'The kit copy in game/ui changed after the UI measurement: run node tools/ui-olcum.js')
# The game ships its own skin (bar A) (game/gorunum): the measurement must be of the current skin files
if (GAME / 'gorunum/skin.css').is_file():
    require(olcum.get('gorunumSha') == digest(GAME / 'gorunum/skin.css') + ':' + digest(GAME / 'gorunum/skin.js'), 'The game skin (game/gorunum) changed after the UI measurement: run node tools/ui-olcum.js')

# ---------- the proof pack (clip audit, strips, mascot states, transition, motion, image statistics) ----------
kanit = load(QA / 'kanit/kanit.json')
require(kanit is not None, 'No proof pack: run node tools/kanit.js')
# Moonskip / Snow Shaker (3 Dec 2026): no mascot (owner: as mascot-free as possible); tools/ayar.json "maskot": false drops that part
# 3 Dec 2026: 'olcum' (kits/tools/olcum.py) is the kit's slot statistics: it looks for a spinning board between frames and cannot
# measure a Burst round that plays in one fixed view ("Ölçülemedi: spin ekranda görünmedi"). It must have run; its result is a note
# in the package (qa/kanit/olcum.md), not a gate. Every other proof part still gates.
require('olcum' in kanit.get('parcalar', {}), 'Proof pack part olcum never ran (node tools/kanit.js olcum)')
bad = [k for k in ('denetim', 'serit', 'maskot', 'gecis', 'hareket') if (k != 'maskot' or AYAR.get('maskot', True)) and not (kanit.get('parcalar', {}).get(k) or {}).get('gecti')]
require(not bad, 'Proof pack parts missing or failed: ' + ', '.join(bad) + ' (node tools/kanit.js ' + ' '.join(bad) + ')')
defs = anim_defs()
require(defs or DENE, 'No animation definitions found (game/anim/, game/assets/; or list them in tools/ayar.json "tanimlar").')
stage_files = [p for p in [GAME / 'sahne-oyun.js'] if p.is_file()] + defs
stage_changed = max(p.stat().st_mtime for p in stage_files)
newest = max(stage_files, key=lambda p: p.stat().st_mtime)
require((QA / 'kanit/kanit.json').stat().st_mtime >= stage_changed, 'Symbols, mascot or stage changed after the proof pack (' + newest.relative_to(ROOT).as_posix() + '): run node tools/kanit.js')
print('proof pack newer than the stage and %d animation definitions' % len(defs))

# ---------- sound: measured, no red, the game's own pack is real ----------
ses = load(QA / 'ses/ozet.json')
require(ses is not None, 'No sound audit: run node tools/ses-denetim.js')
for name, r in ses.get('paketler', {}).items():
    require(DENE or r.get('durum') != 'yer-tutucu', 'Sound pack "' + name + '" is the placeholder (aliases only): produce the game\'s pack with kits/ses.')
    require((DENE and r.get('durum') == 'yer-tutucu') or r.get('durum') in ('yesil', 'sari'), 'Sound pack "' + name + '" is red or missing: ' + str(r.get('rapor') or r.get('durum')))
sound_changed = max([p.stat().st_mtime for p in (GAME / 'assets/ses').rglob('*') if p.is_file()] + [0])
require((QA / 'ses/ozet.json').stat().st_mtime >= sound_changed, 'Sound files changed after the audit: run node tools/ses-denetim.js')

# ---------- index.html loads only what exists ----------
srcs = re.findall(r'(?:src|href)="([^"]+)"', (GAME / 'index.html').read_text(encoding='utf-8'))
missing = [x for x in srcs if not x.startswith(('http', 'data:', '#')) and not (GAME / x).is_file()]
require(not missing, 'index.html loads files that do not exist: ' + ', '.join(missing))
require(not [x for x in srcs if x.startswith('http')], 'index.html loads from another host (Stake: every file ships with the game).')

# ---------- what ships: loaded files + what they name ----------
used = {GAME / s for s in served if (GAME / s).is_file()}
# folders that ship whole (tools/ayar.json "pakete"): pictures the code builds by name are not always loaded during the run
for folder in AYAR.get('pakete') or []:
    d = GAME / folder
    require(d.is_dir(), 'tools/ayar.json "pakete" names a folder that does not exist in game/: ' + folder)
    used.update(p for p in d.rglob('*') if p.is_file() and not dev_only(p.relative_to(GAME)))
REF = re.compile(r'["\'(]([\w./-]+\.(?:webp|png|jpg|jpeg|svg|mp3|webm|ogg|m4a|woff2?|ttf|json|js|css))["\')]')
for t in [p for p in list(used) if p.suffix.lower() in ('.js', '.css', '.json', '.html')]:
    text = t.read_text(encoding='utf-8', errors='ignore')
    names = set(REF.findall(text))
    if t.name == 'manifest.json':                         # a sound manifest names takes without extension (kits/ses)
        m = load(t) or {}
        fmts = m.get('formats') or ['mp3']
        for e in list((m.get('events') or {}).values()) + list((m.get('music') or {}).values()):
            for f in (e or {}).get('files') or ([e['file']] if isinstance(e, dict) and e.get('file') else []):
                names.update(f if Path(f).suffix else f + '.' + x for x in fmts)
    for n in names:
        # a sound ships when it was loaded or a served sound manifest names it (a skin's own sound list is dead weight when the
        # shared sound engine plays the brand pack instead)
        if Path(n).suffix.lower() in ('.mp3', '.webm', '.ogg', '.m4a') and t.name != 'manifest.json':
            continue
        for base in (t.parent, GAME, t.parent.parent):
            c = (base / n).resolve()
            if c.is_file() and GAME.resolve() in c.parents:
                used.add(Path(c))
# a font's licence ships with the font (OFL asks for it)
for f in [p for p in list(used) if p.suffix.lower() in ('.woff2', '.woff', '.ttf')]:
    used.update(q for q in f.parent.iterdir() if q.is_file() and re.match(r'^(OFL|LICEN[CS]E)', q.name, re.I))
used = {Path(os.path.normcase(str(p.resolve()))) for p in used}
ship = sorted(p for p in shipped_all if Path(os.path.normcase(str(p.resolve()))) in used)
unused = sorted(p.relative_to(GAME).as_posix() for p in shipped_all if p not in ship)
require((GAME / 'index.html') in ship and (GAME / 'engine.js') in ship, 'The loaded-file list does not hold index.html and engine.js: run the full node tools/checks.js.')
print('front end: %d files ship, %d left out as unused' % (len(ship), len(unused)))
for u in (unused if KURU else unused[:40]):
    print('  unused: ' + u)
if KURU:
    print('--kuru: every gate is green; nothing written.')
    sys.exit(0)

# ---------- build ----------
if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir(parents=True)
manifest = {'game': AYAR.get('ad'), 'slug': AYAR.get('slug'), 'brand': AYAR.get('marka'), 'version': VERSION, 'packages': {}, 'files': [], 'unused': unused}
modes = len(json.loads((ROOT / 'publish/index.json').read_text())['modes'])
for name, source, files in [('frontend', GAME, ship), ('math', ROOT / 'publish', None), ('store-art', store_dir(), None)]:
    if files is None:
        if not source.is_dir():
            print('note: ' + name + '/ does not exist; skipped')
            continue
        files = sorted(p for p in source.rglob('*') if p.is_file())
    if name == 'math':
        require(len(files) == 1 + 2 * modes, 'Expected index.json plus a book and a lookup table per mode in publish/.')
    if not files:
        continue
    folder = OUT / name
    for p in files:
        rel = p.relative_to(source)
        (folder / rel).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(p, folder / rel)
        manifest['files'].append({'package': name, 'path': rel.as_posix(), 'bytes': p.stat().st_size, 'sha256': digest(p)})
    archive = OUT / (NAME + '-v' + VERSION + '-' + name + '.zip')
    with zipfile.ZipFile(archive, 'w', allowZip64=True) as z:
        for p in files:
            method = zipfile.ZIP_STORED if p.suffix.lower() in {'.zst', '.png', '.webp', '.jpg', '.mp3', '.webm', '.woff2', '.ogg', '.m4a'} else zipfile.ZIP_DEFLATED
            z.write(p, p.relative_to(source).as_posix(), compress_type=method)
    with zipfile.ZipFile(archive) as z:
        require(z.testzip() is None and len(z.namelist()) == len(files), 'Archive check failed: ' + archive.name)
    size = sum(p.stat().st_size for p in files)
    manifest['packages'][name] = {'file': archive.name, 'folder': name, 'files': len(files), 'bytes': size}
    print('%-10s %4d files  %7.1f MB' % (name, len(files), size / 1e6))

# release notes: each under its own name (two files called ozet.txt used to overwrite each other)
for source, target in [('YUKLEME-TR.md', None), ('TASARIM.md', None), ('math/report.json', None), ('math/validation.json', None), ('math/verify.log', None),
                       ('qa/checks/checks.json', None), ('qa/checks/ozet.txt', 'checks-ozet.txt'), ('qa/ui-olcum/' + AYAR['marka'] + '/ozet.txt', 'ui-olcum-ozet.txt'),
                       ('qa/kanit/kanit.json', None), ('qa/ses/ozet.json', 'ses-ozet.json')]:
    if (ROOT / source).exists():
        shutil.copyfile(ROOT / source, OUT / (target or Path(source).name))
(OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
print('Release ready: ' + str(OUT))

if '--desktop' in args:
    desk = Path.home() / 'Desktop' / (NAME + '-YUKLE')
    if desk.exists():
        shutil.rmtree(desk)
    shutil.copytree(OUT, desk)
    print('Copied to ' + str(desk))
