# Cuts the pose sheets of the drawn battlefield apart into public/paper/ and writes where the feet of each drawing stand (src/paper/poses.json).   python3 -I tools/art/paper_pack.py [contact sheet.jpg]
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
SHEETS = {'rogue-front-a': ['rogue-f-' + x for x in ('ready', 'run', 'wind', 'slash', 'leap', 'hurt')], 'rogue-back-a': ['rogue-b-' + x for x in ('ready', 'run', 'wind', 'slash', 'leap', 'hurt')],
 'rogue-front-b': ['rogue-f-' + x for x in ('fade', 'land', 'guard', 'kneel', 'down', 'won')], 'rogue-back-b': ['rogue-b-' + x for x in ('fade', 'land', 'guard', 'kneel', 'down', 'won')],
 'toller': ['toller-f-ready', 'toller-f-wind', 'toller-f-slash', 'toller-b-ready', 'toller-b-slash', 'toller-b-hurt'], 'wick': ['wick-f-ready', 'wick-f-wind', 'wick-f-slash', 'wick-b-ready', 'wick-b-slash', 'wick-b-hurt'],
 'props': ['stump', 'pillar', 'wall', 'candles', 'statue', 'banner']}
FEET = json.load(open('tools/art/paper-feet.json')) if os.path.exists('tools/art/paper-feet.json') else {} # by hand: [x, y] as a share of the drawing
os.makedirs('public/paper', exist_ok=True); os.makedirs('src/paper', exist_ok=True); out = {}; shown = []
src = lambda n: Image.open(next(p for p in (f'hero/art/paper/{n}.png', f'hero/art/paper/{n}.webp') if os.path.exists(p))).convert('RGBA')
for s, names in SHEETS.items():
    im = src(s); A = np.asarray(im)[..., 3]; h, w = A.shape; lab, k = nd.label(nd.binary_dilation(A > 24, iterations=3)); c = nd.center_of_mass(A > 24, lab, range(1, k + 1)); cell = np.zeros(k + 1, int) - 1
    for i, (y, x) in enumerate(c): cell[i + 1] = int(y // (h / 2)) * 3 + int(x // (w / 3))
    own = cell[lab]
    for i, n in enumerate(names):
        m = own == i; a = np.asarray(im).copy(); a[..., 3] = np.where(m, A, 0); ys, xs = np.where(a[..., 3] > 24); y0, y1, x0, x1 = max(0, ys.min() - 4), min(h, ys.max() + 5), max(0, xs.min() - 4), min(w, xs.max() + 5); p = Image.fromarray(a[y0:y1, x0:x1]); B = np.asarray(p)[..., 3] > 128
        low = np.where(B[int(B.shape[0] * .86):].any(0))[0]; fx = float((low.min() + low.max()) / 2 / B.shape[1]); fx, fy = FEET.get(n, [fx, .955]); q = p.resize((round(p.width * .85), round(p.height * .85)), Image.LANCZOS); q.save(f'public/paper/{n}.webp', quality=86)
        out[n] = dict(w=p.width, h=p.height, x=round(fx, 3), y=round(fy, 3)); shown.append((n, p, fx, fy))
json.dump(out, open('src/paper/poses.json', 'w'), indent=0)
f = src('floor').convert('RGB').resize((1400, 1400), Image.LANCZOS); f.save('public/paper/floor.webp', quality=88); src('far').convert('RGB').resize((1920, 1080), Image.LANCZOS).save('public/paper/far.webp', quality=84)
if len(sys.argv) > 1:
    W = Image.new('RGB', (9 * 210, 5 * 225), (205, 195, 180)); d = ImageDraw.Draw(W)
    for i, (n, p, fx, fy) in enumerate(shown):
        k = min(200 / p.width, 200 / p.height); q = p.resize((int(p.width * k), int(p.height * k))); x, y = i % 9 * 210 + 5, i // 9 * 225 + 5; W.paste(q, (x, y), q); X, Y = x + fx * q.width, y + fy * q.height; d.line((X - 14, Y, X + 14, Y), fill=(0, 90, 255), width=3); d.line((X, Y - 14, X, Y + 8), fill=(0, 90, 255), width=3); d.text((x, y + 205), n, fill=(0, 0, 0))
    W.save(sys.argv[1], quality=88)
