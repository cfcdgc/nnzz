"""Build the three upload archives from verified local files. No third-party packages."""
from pathlib import Path
import hashlib
import json
import shutil
import zipfile

ROOT = Path(__file__).resolve().parents[1]
VERSION = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version']
OUT = ROOT / 'release' / ('v' + VERSION)

def digest(p):
    h = hashlib.sha256()
    with p.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()

def require(condition, message):
    if not condition:
        raise SystemExit(message)

validation = json.loads((ROOT / 'math/validation.json').read_text(encoding='utf-8'))
browser = json.loads((ROOT / 'qa/browser-validation.json').read_text(encoding='utf-8'))
require(validation['passed'] and validation['fullVerification'], 'Run npm run verify first.')
require(validation['engineSha256'] == digest(ROOT / 'engine.js'), 'Engine changed: rerun verification.')
require(digest(ROOT / 'engine.js') == digest(ROOT / 'game/engine.js'), 'Engine copies differ.')
verified_time = (ROOT / 'math/validation.json').stat().st_mtime
require(all(p.stat().st_mtime <= verified_time for p in (ROOT / 'publish').iterdir() if p.is_file()), 'Math files changed: rerun npm run verify.')
require(browser['passed'], 'Browser regression checks have not passed.')
for name, expected in browser['sourceHashes'].items():
    require(digest(ROOT / name) == expected, 'Source changed after browser checks: ' + name)

OUT.mkdir(parents=True, exist_ok=True)
manifest = {'game': 'Fizz Lab', 'version': VERSION, 'packages': {}, 'files': []}
for name, source in [('frontend', ROOT / 'game'), ('math', ROOT / 'publish'), ('store-art', ROOT / 'art/out')]:
    files = sorted(p for p in source.rglob('*') if p.is_file())
    if name == 'math':
        require(len(files) == 13, 'Expected 13 math upload files.')
    if name == 'frontend':
        require((source / 'index.html').is_file(), 'Frontend index.html is missing.')
    archive = OUT / ('FizzLab-v' + VERSION + '-' + name + '.zip')
    with zipfile.ZipFile(archive, 'w', allowZip64=True) as z:
        for p in files:
            relative = p.relative_to(source).as_posix()
            method = zipfile.ZIP_STORED if p.suffix.lower() in {'.zst', '.png', '.woff2'} else zipfile.ZIP_DEFLATED
            z.write(p, relative, compress_type=method, compresslevel=1)
            manifest['files'].append({'package': name, 'path': relative, 'bytes': p.stat().st_size, 'sha256': digest(p)})
    with zipfile.ZipFile(archive) as z:
        require(len(z.namelist()) == len(files), 'Archive file count differs.')
        expected = {f['path']: f['sha256'] for f in manifest['files'] if f['package'] == name}
        for entry in z.infolist():
            h = hashlib.sha256()
            with z.open(entry) as stream:
                for chunk in iter(lambda: stream.read(1024 * 1024), b''):
                    h.update(chunk)
            require(h.hexdigest() == expected[entry.filename], 'Archive content differs: ' + entry.filename)
    manifest['packages'][name] = {'file': archive.name, 'bytes': archive.stat().st_size, 'sha256': digest(archive), 'files': len(files)}
    print(name + ': ' + str(len(files)) + ' files; CRC verified; ' + archive.name)

for source in ['PUBLISH.md', 'qa/SON-KONTROLLER-TR.md', 'math/report.json', 'math/validation.json', 'qa/browser-validation.json']:
    shutil.copyfile(ROOT / source, OUT / Path(source).name)
shutil.copyfile(ROOT / 'art/README.md', OUT / 'ART-TR.md')
(OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
print('Release ready: ' + str(OUT))
