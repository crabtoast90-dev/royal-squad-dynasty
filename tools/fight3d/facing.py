"""Which way did a part come out? A solid view from +Z and from -Z, and the turn that makes it symmetrical.   python3 tools/fight3d/facing.py out.png knight/body rogue/head ..."""
import os, sys
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glb import load, tint
def view(P, C, s, n=420):
    x = np.round((P[:, 0] * s + .62) / 1.24 * n).astype(int); y = np.round((1.02 - P[:, 1]) / 1.04 * n).astype(int); z = P[:, 2] * s; im = np.full((n, n, 3), 210, np.uint8); d = np.full((n, n), -9.)
    ok = (x > 1) & (x < n - 2) & (y > 1) & (y < n - 2); x, y, z, C = x[ok], y[ok], z[ok], C[ok]; o = np.argsort(z)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1): i, j, zz, cc = y[o] + a, x[o] + b, z[o], C[o]; k = zz >= d[i, j]; im[i[k], j[k]] = (cc[k] * 255).astype(np.uint8); np.maximum.at(d, (i, j), zz)
    return im
R = []
for q in sys.argv[2:]:
    c, p = q.split('/'); m = load(f'hero/fight3d/{c}/raw-{p}.glb'); P = m['P']; P[:, 1] -= P[:, 1].min(); P /= P[:, 1].max(); F = m['F']; t = tint(m); r = np.random.default_rng(1); a = r.random((len(F), 2, 2)); a = np.where(a.sum(2, keepdims=True) > 1, 1 - a, a); T = P[F]; S = (T[:, None, 0] + a[..., :1] * (T[:, None, 1] - T[:, None, 0]) + a[..., 1:] * (T[:, None, 2] - T[:, None, 0])).reshape(-1, 3); C = np.repeat(t[F].mean(1), 2, 0); S, C = np.vstack([S, P]), np.vstack([C, t]); R.append(np.vstack([view(S, C, 1), view(S, C, -1)]))
    if p == 'head':
        Q = P[r.choice(len(P), 2500)]; best = []
        for deg in range(-60, 61, 3):
            h = np.radians(deg); X = Q[:, 0] * np.cos(h) + Q[:, 2] * np.sin(h); Z = Q[:, 2] * np.cos(h) - Q[:, 0] * np.sin(h)
            for o in np.arange(-.12, .121, .02): best.append((np.minimum(cKDTree(np.stack([X, Q[:, 1], Z], 1)).query(np.stack([2 * o - X, Q[:, 1], Z], 1))[0], .05).mean(), deg, round(o, 2)))
        print(q, 'turn about y, middle x after it:', sorted(best)[:3])
Image.fromarray(np.hstack(R)).save(sys.argv[1])
