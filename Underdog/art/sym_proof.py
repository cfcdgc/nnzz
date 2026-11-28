# Assembled symbols (from parts) next to the whole symbols of sheet s1, at source size, on the board colour.
import sys
from PIL import Image
import symdef, layout as L
A = symdef.assemblies()
names = ['H1', 'H4', 'H2', 'H3', 'S']
S = Image.new('RGBA', (5 * 400, 760), L.FLOOR + (255,))
for i, n in enumerate(names):
    c, _ = symdef.flatten(A[n])
    S.alpha_composite(c, (i * 400 + (400 - c.width) // 2, 20 + (360 - c.height) // 2))
    w = symdef.cut(n)
    S.alpha_composite(w, (i * 400 + (400 - w.width) // 2, 390 + (360 - w.height) // 2))
sc = float(sys.argv[2]) if len(sys.argv) > 2 else 0.75
S = S.resize((round(S.width * sc), round(S.height * sc)), Image.LANCZOS)
S.convert('RGB').save(sys.argv[1], quality=88); print(S.size)
