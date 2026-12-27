"""Prints middles of the limbs at several heights, to fill in fit.py.   python3 tools/fight3d/joints.py <class>"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glb import load
m = load(f'hero/fight3d/{sys.argv[1]}/raw-body.glb'); P = m['P']; P[:, 1] -= P[:, 1].min(); P /= P[:, 1].max()
def gap(v, w):                                                            # the widest empty stretch of x in a slice: between arm and trunk
    v = np.sort(v); d = np.diff(v); ok = (v[:-1] > .04) & (v[:-1] < .30); return (v[:-1][ok][d[ok].argmax()], d[ok].max()) if ok.any() else (0, 0)
for S in (1, -1):
    Q = P * [S, 1, 1]; print('left' if S > 0 else 'right')
    for y in np.arange(.94, .02, -.04):
        q = Q[(np.abs(Q[:, 1] - y) < .012) & (Q[:, 0] > 0)]
        if len(q) < 5: continue
        x, g = gap(q[:, 0], y); a = q[q[:, 0] > x + 1e-6] if g > .012 else q; f = lambda r: f'({(r[:, 0].min() + r[:, 0].max()) / 2:.3f} {(r[:, 2].min() + r[:, 2].max()) / 2:+.3f}) w{np.ptp(r[:, 0]):.3f}'; print(f'  {y:.2f}', 'arm' if g > .012 else 'all', f(a), 'trunk to', f'{x:.3f}' if g > .012 else '-', f(q[q[:, 0] <= x]) if g > .012 else '')
