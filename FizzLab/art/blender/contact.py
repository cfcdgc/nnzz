"""Tile rendered symbols onto the game's purple board colour for a quick look.
Usage: blender --background --factory-startup --python contact.py -- <outfile> <cell_px> <png> [png...]"""
import sys, bpy
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:]
out, cell, files = argv[0], int(argv[1]), argv[2:]
cols = min(len(files), 6)
rows = (len(files) + cols - 1) // cols
bg = np.array([0x24 / 255, 0x1b / 255, 0x45 / 255, 1.0], dtype=np.float32)
sheet = np.tile(bg, (rows * cell, cols * cell, 1))
for i, f in enumerate(files):
    img = bpy.data.images.load(f)
    img.scale(cell, cell)
    a = np.array(img.pixels[:], dtype=np.float32).reshape(cell, cell, 4)
    r, c = divmod(i, cols)
    y0 = (rows - 1 - r) * cell
    dst = sheet[y0:y0 + cell, c * cell:(c + 1) * cell]
    al = a[..., 3:4]
    dst[..., :3] = a[..., :3] * al + dst[..., :3] * (1 - al)
    bpy.data.images.remove(img)
im = bpy.data.images.new('sheet', cols * cell, rows * cell, alpha=True)
im.pixels[:] = sheet.ravel().tolist()
im.filepath_raw = out; im.file_format = 'PNG'; im.save()
print('SHEET', out)
