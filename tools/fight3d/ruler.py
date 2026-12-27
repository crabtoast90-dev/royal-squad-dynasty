"""Front and side of a raw model with a ruler, to read the joints off.   python3 tools/fight3d/ruler.py <class> <part> out.png    Units: the model's own height is 1, floor at 0."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glb import load, tint
c, p, out = sys.argv[1:4]; m = load(f'hero/fight3d/{c}/raw-{p}.glb'); P = m['P'].copy(); h = np.ptp(P[:, 1]); P[:, 1] -= P[:, 1].min(); P /= h; print(p, 'size', np.ptp(P, 0).round(3), 'x', P[:, 0].min().round(3), P[:, 0].max().round(3), 'z', P[:, 2].min().round(3), P[:, 2].max().round(3), len(m['F']), 'triangles')
S = 1100; W = Image.new('RGB', (S * 2, S + 40), '#fff'); rng = np.random.default_rng(1); f = m['F'][rng.integers(0, len(m['F']), 900000)]; b = rng.dirichlet([1, 1, 1], len(f)); Q = (P[f] * b[..., None]).sum(1); UV = (m['UV'][f] * b[..., None]).sum(1); a = np.asarray(m['color'].resize((1024, 1024))); u = (UV % 1 * 1023).astype(int); C = a[u[:, 1], u[:, 0]]
for k, (ax, dep) in enumerate(((0, 2), (2, 0))):
    im = np.full((S + 40, S, 3), 255, np.uint8); x = ((Q[:, ax] + .5) * S).astype(int); y = (S + 20 - Q[:, 1] * S).astype(int); o = np.argsort(Q[:, dep] if k == 0 else Q[:, 0]); ok = (x[o] >= 0) & (x[o] < S - 1) & (y[o] > 0) & (y[o] < S + 39); o = o[ok]
    for dx in (0, 1):
        for dy in (0, 1): im[y[o] - dy, x[o] + dx] = C[o]
    W.paste(Image.fromarray(im), (k * S, 0))
d = ImageDraw.Draw(W)
for k in range(2):
    for i in range(0, 21): v = i / 20; y = S + 20 - v * S; d.line((k * S, y, k * S + S, y), fill='#0af' if i % 2 else '#f0a'); d.text((k * S + 2, y - 11), f'{v:.2f}', fill='#000'); x = k * S + v * S; d.line((x, 0, x, S + 40), fill='#0af' if i % 2 else '#f0a'); d.text((x + 2, 0), f'{v - .5:.2f}', fill='#000')
W.save(out)
