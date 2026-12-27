"""Joins one class's generated parts into a figure the fight can load: one mesh, one picture, weights to the joints of src/fight3d/figure/rig.js.
   python3 tools/fight3d/assemble.py knight        writes public/fight3d/figures/knight.bin, .json, .webp
Joints are read off the raw body with ruler.py (its own height is 1, floor 0, facing +Z, its left +X). The body is stretched limb by limb to the rig's own bone lengths.
Head, weapon, shoulder plates and extras are stiff: each belongs to one joint."""
import json, os, sys
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glb import load, tint, weld, islands, keep
from fit import FIT
v3 = lambda *a: np.array(a, float)
BONES = ['hips', 'spine', 'chest', 'head', 'sword', 'gunR', 'gunL'] + [n + s for n in ('uarm', 'farm', 'hand', 'paul', 'thigh', 'shin', 'foot', 'toe') for s in 'LR']; ix = {n: i for i, n in enumerate(BONES)}
RIG = dict(uarm=.30, farm=.30, thigh=.478, shin=.470, trunk=.572)      # metres between the rig's joints; trunk: hip joint to shoulder joint, straight up
smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1)); unit = lambda a: a / np.linalg.norm(a)


def seg(P, a, b): d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1)


def bind(o, X, Y, Z, s):
    """Source space to a joint's own space: turned into its axes and stretched along them."""
    M = np.eye(4); M[:3, :3] = np.diag(s) @ np.stack([X, Y, Z]); M[:3, 3] = -M[:3, :3] @ o; return M


def limb(a, b, fw, s, L): Y = unit(a - b); Z = unit(fw - Y * (fw @ Y)); return bind(a, np.cross(Y, Z), Y, Z, v3(s, L / np.linalg.norm(a - b), s))


def body(c, J):
    m = load(f'hero/fight3d/{c}/raw-body.glb'); P = m['P']; P[:, 1] -= P[:, 1].min(); P /= P[:, 1].max()
    if J.get('flip'): P *= v3(-1, 1, -1); m['N'] *= v3(-1, 1, -1)
    if J.get('cut'): g = P[m['F']].mean(1); m = keep(m, ~J['cut'](g)); P = m['P']
    I = islands(m['F'], weld(P)); u, n = np.unique(I, return_counts=True); m = keep(m, np.isin(I, u[n > 40])); P = m['P']
    j = {n: {S: v3(*(J[n + S] if n + S in J else np.array(J[n]) * v3(1 if S == 'L' else -1, 1, 1))) for S in 'LR'} for n in ('shoulder', 'elbow', 'wrist', 'fist', 'hip', 'knee', 'ankle')}
    for S in 'LR':                                                                     # the back pictures showed toes too: what sticks out behind the heel is pressed in
        an = j['ankle'][S]; f = (P[:, 1] < an[1] * 1.15) & (P[:, 0] * an[0] > 0); d = np.minimum(P[:, 2] - (an[2] - .032), 0); P[f, 2] -= (d * .85)[f]
    leg = np.linalg.norm(j['hip']['L'] - j['ankle']['L']); s = J.get('s', (RIG['thigh'] + RIG['shin']) / leg); y0, y1 = j['hip']['L'][1], j['shoulder']['L'][1]; kv = RIG['trunk'] / (y1 - y0); print(c, 'scale', round(s, 3), 'trunk', round(kv, 3), 'shoulder half width', round(j['shoulder']['L'][0] * s, 3))
    E = np.eye(3); zc = J.get('z', 0); B = {n: bind(v3(0, y0 + h / kv, zc), *E, v3(s, kv, s)) for n, h in (('hips', .055), ('spine', .13), ('chest', .28))}
    w = np.zeros((len(P), len(BONES))); x, y = P[:, 0], P[:, 1]; at = lambda h: y0 + h / kv
    lo, hi = J.get('bend', (.10, .22)); a, b = smooth((y - at(lo)) / (.09 / kv)), smooth((y - at(hi)) / (.10 / kv)); w[:, ix['hips']] = 1 - a; w[:, ix['spine']] = a * (1 - b); w[:, ix['chest']] = a * b; legs = np.zeros_like(w); fw = v3(0, 0, 1)
    for S in 'LR':
        k = 1 if S == 'L' else -1; sh, el, wr, fi, hp, kn, an = [j[n][S] for n in ('shoulder', 'elbow', 'wrist', 'fist', 'hip', 'knee', 'ankle')]; q = x * k
        B['uarm' + S] = limb(sh, el, fw, s, RIG['uarm']); B['farm' + S] = limb(el, wr, fw, s, RIG['farm']); f = unit(fi - wr); Y = unit(fw - f * (fw @ f)); hs = s * J.get('fistsize', 1); B['hand' + S] = bind(fi, np.cross(Y, f), Y, f, v3(hs, hs, hs)); B['paul' + S] = bind(sh, *E, v3(s, s, s))
        B['thigh' + S] = limb(hp, kn, fw, s, RIG['thigh']); B['shin' + S] = limb(kn, an, fw, s, RIG['shin']); fs = s; B['foot' + S] = bind(an, *E, v3(fs, .088 / an[1], fs)); B['toe' + S] = bind(an + v3(0, -.044 * an[1] / .088, .115 / fs), *E, v3(fs, .088 / an[1], fs))
        # arm: everything outside the line of the armpit
        out = J['armpit'] + J.get('lean', .35) * np.maximum(0, sh[1] - y) * J.get('leaning', 1); near = np.minimum(np.minimum(seg(P, sh, el), seg(P, el, wr)), seg(P, wr, fi)); arm = smooth((q - out) / J.get('soft', .035) + .5) * (near < J.get('reach', .11))
        t1 = smooth(((P - el) @ unit(unit(el - sh) + unit(wr - el))) / .05 + .5); t2 = smooth(((P - wr) @ unit(fi - wr)) / .02 + .5); A = np.zeros_like(w); A[:, ix['uarm' + S]] = 1 - t1; A[:, ix['farm' + S]] = t1 * (1 - t2); A[:, ix['hand' + S]] = t1 * t2; w = w * (1 - arm)[:, None] + A * arm[:, None]
        half = smooth(q / .02 + .5); top = smooth((J['crotch'] + J.get('fold', .05) - y) / J.get('foldsoft', .07)); t1 = smooth((kn[1] - y) / .045 + .5); t2 = smooth((an[1] * 1.12 - y) / .03 + .5); toe = smooth((P[:, 2] - an[2] - .062) / .03) * (y < an[1]); A = np.zeros_like(w); A[:, ix['thigh' + S]] = 1 - t1; A[:, ix['shin' + S]] = t1 * (1 - t2); A[:, ix['foot' + S]] = t1 * t2 * (1 - toe); A[:, ix['toe' + S]] = t1 * t2 * toe
        g = top * half * (near > J.get('clear', .045) if J.get('handslow') else 1) * (np.abs(x) < J.get('legout', .16)); legs += A * g[:, None]
    f = legs.sum(1); armed = sum(w[:, ix[n + S]] for n in ('uarm', 'farm', 'hand') for S in 'LR'); legs *= (1 - armed)[:, None]; f = f * (1 - armed); w = w * (1 - f)[:, None] + legs; w /= w.sum(1, keepdims=True)
    W = weld(P); n = W.max() + 1; ww = np.zeros((n, len(BONES))); np.add.at(ww, W, w); ww /= np.bincount(W, minlength=n)[:, None]; T = W[m['F']]; e = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); G = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr(); G.data[:] = 1; D = np.maximum(np.asarray(G.sum(1)).ravel(), 1)
    for _ in range(J.get('rounds', 8)): ww = .5 * ww + .5 * (G @ ww) / D[:, None]
    m['W'] = ww[W]; return m, B


def stiff(c, name, o):
    """A part that never bends: turned, sized in metres and moved into its joint's own space."""
    m = load(f'hero/fight3d/{c}/raw-{o.get("file", name)}.glb'); P = m['P']; P[:, 1] -= P[:, 1].min(); P /= P[:, 1].max()
    if o.get('warp'): P[:] = o['warp'](P)
    if o.get('keep'): m = keep(m, o['keep'](P[m['F']].mean(1), tint(m)[m['F']].mean(1))); P = m['P']
    R = np.eye(3)
    for ax, deg in o.get('turn', []): a = np.radians(deg); k, l = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[ax]; r = np.eye(3); r[k, k] = r[l, l] = np.cos(a); r[l, k] = np.sin(a); r[k, l] = -np.sin(a); R = r @ R
    if o.get('mirror'): m['P'] = m['P'] * v3(-1, 1, 1); m['N'] = m['N'] * v3(-1, 1, 1); m['F'] = m['F'][:, ::-1]
    m['P'] = ((m['P'] - v3(*o['pivot'])) * v3(*np.broadcast_to(o['size'], 3))) @ R.T + v3(*o.get('at', (0, 0, 0))); m['N'] = m['N'] @ R.T; w = np.zeros((len(m['P']), len(BONES))); w[:, ix[o['bone']]] = 1; m['W'] = w; print(' ', name, m['P'].min(0).round(2), m['P'].max(0).round(2)); return m


def main(c):
    J = FIT[c]; b, B = body(c, J); parts = [('body', b, 1280)] + [(n, stiff(c, n, o), o.get('px', 768 if n == 'head' else 512)) for n, o in J['parts'].items()]
    # stiff parts are stored in their joint's own space already; the bind of that joint is undone for them, so one mesh serves
    for n, m, _ in parts[1:]:
        k = int(np.argmax(m['W'][0])); M = np.linalg.inv(B[BONES[k]]) if BONES[k] in B else np.eye(4); m['P'] = m['P'] @ M[:3, :3].T + M[:3, 3]; N = m['N'] @ np.linalg.inv(M[:3, :3]); m['N'] = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    # one picture for all of it
    W, H, place, x, y = 2304, 1280, {}, 1280, 0; sheet = Image.new('RGB', (W, H), '#888')
    for n, m, px in parts:
        f = J['parts'].get(n, {}).get('file', n)
        if f not in place:
            if n == 'body': p = (0, 0)
            else:
                if y + px > H or x + px > W: raise SystemExit('the picture is full at ' + n)
                p = (x, y); x, y = (x + px, y) if x + 2 * px <= W else (1280, y + px)
            place[f] = (*p, px); sheet.paste(m['color'].resize((px, px), 1), p)
        X, Y, q = place[f]; m['UV'] = (np.clip(m['UV'], .001, .999) * q + v3(X, Y)) / v3(W, H)
    P, N, UV, WW, C = [np.vstack(a) for a in zip(*[(m['P'], m['N'], m['UV'], m['W'], tint({**m, 'color': sheet})) for _, m, _ in parts])]; o = np.cumsum([0] + [len(m['P']) for _, m, _ in parts]); F = np.vstack([m['F'] + k for (_, m, _), k in zip(parts, o)])
    I = np.argsort(-WW, 1)[:, :4]; w = np.take_along_axis(WW, I, 1); w = np.round(w / w.sum(1, keepdims=True) * 255).astype(int); w[:, 0] += 255 - w.sum(1); lo, hi = P.min(0), P.max(0); blob = bytearray(); info = dict(bones=BONES, bind=[[round(float(x), 6) for x in B.get(n, np.eye(4)).T.ravel()] for n in BONES], lo=lo.tolist(), size=(hi - lo).tolist(), rig=J.get('rig', {}), at={})
    def put(n, a):
        while len(blob) % 4: blob.append(0)
        info['at'][n] = [len(blob), int(a.size), a.dtype.str[1:]]; blob.extend(a.tobytes())
    put('pos', np.round((P - lo) / (hi - lo) * 65535).astype('<u2')); put('nor', np.round(np.clip(N, -1, 1) * 127).astype('i1')); put('uv', np.round(UV * 65535).astype('<u2')); put('col', np.round(C * 255).astype('u1')); put('si', I.astype('u1')); put('sw', w.astype('u1')); put('idx', F.astype('<u4').ravel()); out = f'public/fight3d/figures/{c}'; os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out + '.bin', 'wb').write(blob); json.dump(info, open(out + '.json', 'w'), separators=(',', ':')); sheet.save(out + '.webp', quality=84, method=6); print(len(P), 'points', len(F), 'triangles', {k: os.path.getsize(out + k) // 1024 for k in ('.bin', '.json', '.webp')}, 'KB')


main(sys.argv[1])
