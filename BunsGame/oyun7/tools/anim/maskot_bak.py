# Fast authoring look at the beetle (no browser): selected clips as rows of frames, drawn in PIL from pose dumps (poz.js), with the
# real ball sprite at the position the scene puts it for that ball class.
#   python tools/anim/maskot_bak.py <out.jpg> <clip,clip,...> [n=6] [scale=0.3785]
# scale 0.3785 = the in-game size of the beetle on the 1280x720 design stage.
import os, sys, json, subprocess
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cizim
ROOT = cizim.ROOT
BALL_D = {0: 175, 1: 255, 2: 340}          # design units (ball 66 / 97 / 129 px on screen at 0.3785)
BALL_LEFT, GROUND = 246, 242


def ball_extra(cell, origin, scale, cn, f):
    k = int(cn[-1]) if cn[-1].isdigit() and cn[-2] == '_' else 0
    if cn.startswith('iterek'):
        return
    d = BALL_D[k]
    im = cizim.tex('ball')
    if im is None:
        return
    s = max(1, round(d * scale))
    b = im.resize((s, s), Image.LANCZOS)
    x = round(origin[0] + BALL_LEFT * scale); y = round(origin[1] + GROUND * scale - s)
    cell.alpha_composite(b, (x, y))


if __name__ == '__main__':
    out, clips = sys.argv[1], sys.argv[2]
    n = int(sys.argv[3]) if len(sys.argv) > 3 else 6
    scale = float(sys.argv[4]) if len(sys.argv) > 4 else 0.3785
    tmp = os.path.join(ROOT, 'qa', 'tmp', 'poz-maskot.json')
    subprocess.run(['node', os.path.join(ROOT, 'tools', 'anim', 'poz.js'), os.path.join(ROOT, 'game', 'anim', 'maskot.json'), clips, tmp, '--n', str(n)], check=True)
    d = json.load(open(tmp))
    os.remove(tmp)
    print(cizim.sheet(d, out, scale, 0.25, (64, 52, 70), True, extra=ball_extra))
