"""Pack the Blender gemstone frames into web assets.

Usage: python3 pack_assets.py <frames_dir> <site_img_dir>

Outputs:
  gem-spin.webp       6 x 5 atlas of 30 cropped, square frames (for the reel)
  gem-a/b/c.webp      three transparent stills for the CSS stage accents

Crop is a fixed square centred on the gemstone's optical centre so the spin
stays rock-steady; the alpha union across all frames decides the size.
"""
import sys, os
from PIL import Image

FRAMES, OUT = sys.argv[1], sys.argv[2]
COUNT, COLS, ROWS = 30, 6, 5
OPTICAL_CX, OPTICAL_CY = 238, 337  # gem bbox centre in the 480x560 render
SNAP = (2, 13, 22)                 # still frames for gem-a / gem-b / gem-c

names = [os.path.join(FRAMES, 'gem_%03d.png' % i) for i in range(COUNT)]
missing = [n for n in names if not os.path.exists(n)]
if missing:
    raise SystemExit('missing frames: %s' % missing[:4])

frames = [Image.open(n).convert('RGBA') for n in names]
union = None
for im in frames:
    a = im.getchannel('A').point(lambda v: 255 if v > 10 else 0)
    bb = a.getbbox()
    union = bb if union is None else (min(union[0], bb[0]), min(union[1], bb[1]), max(union[2], bb[2]), max(union[3], bb[3]))
print('alpha union', union)
half = int(max(OPTICAL_CX - union[0], union[2] - OPTICAL_CX, OPTICAL_CY - union[1], union[3] - OPTICAL_CY) + 10)
half = (half + 1) // 2 * 2
CELL = half * 2
left, top = OPTICAL_CX - half, OPTICAL_CY - half
print('crop square', CELL, 'at', left, top)

atlas = Image.new('RGBA', (CELL * COLS, CELL * ROWS), (0, 0, 0, 0))
for i, im in enumerate(frames):
    cell = im.crop((left, top, left + CELL, top + CELL))
    atlas.paste(cell, ((i % COLS) * CELL, (i // COLS) * CELL))
atlas.save(os.path.join(OUT, 'gem-spin.webp'), 'WEBP', quality=84, method=6)
print('atlas', atlas.size, os.path.getsize(os.path.join(OUT, 'gem-spin.webp')) // 1024, 'KB')

for tag, idx in zip('abc', SNAP):
    im = frames[idx].crop((left, top, left + CELL, top + CELL))
    im = im.resize((280, 280), Image.LANCZOS)
    p = os.path.join(OUT, 'gem-%s.webp' % tag)
    im.save(p, 'WEBP', quality=88, method=6)
    print('still', tag, 'frame', idx, os.path.getsize(p) // 1024, 'KB')
print('CELL=%d' % CELL)
