# Try background grades against the reference ruler (orkestra/referans/bizim-fark-olcum.py) on the code-built layout.
#   python art/tune_bg.py [name ...]      measures GRADES[name] of art/cave_grade.py (default: all four), saves art/qa/tune_<name>.jpg
# Nothing is written into game/assets: the candidate plate and the re-coloured stone props are put into the proof cache only.
import sys, os, importlib.util
from PIL import Image
import proofs, build_game, cave_grade, layout as L
spec = importlib.util.spec_from_file_location('olcum', os.path.join(proofs.HERE, '..', '..', '..', 'orkestra', 'referans', 'bizim-fark-olcum.py'))
ol = importlib.util.module_from_spec(spec); spec.loader.exec_module(ol)
raw = Image.open(os.path.join(proofs.HERE, 'gen', 'raw', 'bg.png')).convert('RGB')
key = proofs.DOC['scene']['bg']['file']
o, i = (318, 102, 963, 631), (360, 168, 920, 616)
KEYS = ('koyu_V10_pct', 'canli_pct', 'sicak_10_50_pay', 'en_buyuk_ton_pay', 'ton_kutusu_5pct', 'zemin_V', 'zemin_S', 'tahta_V', 'zemin_ayrinti_orani', 'sembol_uzun_kenar_pct', 'sembol_kaplama_pct')


def props_to_cache():
    for n, g in cave_grade.PROP_HUE.items():
        p = Image.open(os.path.join(proofs.HERE, 'cut', 'props', n + '.png')).convert('RGBA')
        p = cave_grade.stone(build_game.clean_edges(p), **g)
        proofs._c[proofs.DOC['scene']['props'][n]['file']] = p.resize((round(p.width * 0.5), round(p.height * 0.5)), Image.LANCZOS)


def run(name, save=None):
    proofs._c[key] = cave_grade.grade(raw, name).convert('RGBA')
    fr = proofs.layout_frame().convert('RGB')
    if save: fr.save(save, quality=90)
    d = ol.measure(fr, o, i, 5, 4)
    return {k: d[k] for k in KEYS}


if __name__ == '__main__':
    props_to_cache()
    for n in (sys.argv[1:] or list(cave_grade.GRADES)):
        print(n, run(n, os.path.join(proofs.HERE, 'qa', 'tune_%s.jpg' % n)))
