# Turns the painted clips into the figure's frames: keys the green out, finds for every moment of the puppet the matching frame, packs them.   python3 -I tools/art/film_pack.py <puppet folder> [contact.jpg]
# The puppet's camera is known, so the spot the figure stands on is known in every picture: nothing is placed by hand.
import json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
D = sys.argv[1]; O = 'hero/art/film/'; PICK = json.load(open('tools/art/film-pick.json')) # the kept clip of each side, and frames taken from another one
SETS = {'rest': ([4], .66), 'go': (list(range(7, 14)), .5), 'run': (list(range(PICK['cycle'], PICK['cycle'] + 15)), .5), 'stop': (list(range(70, 86)), .5), 'k': (list(range(88, 117)), .66)}
PPM = 960 / (2 * 12.9 * np.tan(np.radians(6))) # pixels of the clip for a metre
def spot(v): a, e = np.radians(v), np.radians(25); return 480 + PPM * .26 * np.sin(a), 480 + PPM * (.80 * np.cos(e) - .26 * np.cos(a) * np.sin(e))
def key(path):
    im = np.asarray(Image.open(path).convert('RGB').resize((960, 960), Image.LANCZOS)).astype(np.float32); b = np.median(np.concatenate([im[:14].reshape(-1, 3), im[:, :14].reshape(-1, 3), im[:, -14:].reshape(-1, 3)]), 0)
    d = im[..., 1] - np.maximum(im[..., 0], im[..., 2]); d0 = b[1] - max(b[0], b[2]); a = np.clip(1.10 - 1.32 * d / d0, 0, 1); a[a < .06] = 0
    lab, k = nd.label(nd.binary_dilation(a > .3, iterations=2)); size = nd.sum(a > .3, lab, range(1, k + 1)); keep = np.isin(lab, [i + 1 for i, s in enumerate(size) if s > max(260, .004 * size.max())]); a *= keep
    c = (im - (1 - a[..., None]) * b) / np.maximum(a[..., None], .12); c = np.where(a[..., None] > .97, im, c); r, bl = c[..., 0], c[..., 2]; top = np.where(bl > r, r + .30 * (bl - r) + 3, bl + .60 * (r - bl) + 3); c[..., 1] = np.minimum(c[..., 1], top); # what green is left in blue hair or brown leather is the background's
    return np.dstack([np.clip(c, 0, 255), a * 255]).astype('uint8')
def dummy(v, f): im = np.asarray(Image.open(f'{D}/f{v}/{f:03d}.jpg').resize((240, 240), Image.BOX)).astype(int); return (np.abs(im - [0, 177, 64]).sum(2) > 110)
def side(v):
    n = PICK['clips'][str(v)]; t = f'{D}/clip-{n}'
    if not os.path.isdir(t): os.makedirs(t); subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{O}{n}.mp4', '-fps_mode', 'passthrough', f'{t}/%03d.png'], check=True)
    N = len(os.listdir(t)); F = [key(f'{t}/{i + 1:03d}.png') for i in range(N)]; M = [np.asarray(Image.fromarray(f[..., 3]).resize((240, 240), Image.BOX)) > 110 for f in F]; Q = [dummy(v, f) for f in range(124)]
    # the clip runs a little early or late: the cheapest path through "how unlike is frame i to moment p"
    C = np.full((124, N), 9.); 
    for p in range(124):
        for i in range(max(0, p - 10), min(N, p + 8)): C[p, i] = 1 - (M[i] & Q[p]).sum() / max(1, (Q[p] | M[i]).sum())
    A, B = C.copy(), np.zeros((124, N), int)
    for p in range(1, 124):
        for i in range(N): j = max(range(max(0, i - 2), i + 1), key=lambda j: -(A[p - 1, j] + (.025 if j == i else .02 if j == i - 2 else 0))); A[p, i] += A[p - 1, j] + (.025 if j == i else .02 if j == i - 2 else 0); B[p, i] = j
    i = int(np.argmin(A[-1])); at = [i]
    for p in range(123, 0, -1): i = B[p, i]; at.append(i)
    at = at[::-1]; like = [1 - C[p, at[p]] for p in range(124)]; fx, fy = spot(v); out = {}
    for s, (l, k) in SETS.items():
        for j, p in enumerate(l):
            f = F[at[p]]; a = f[..., 3]; ys, xs = np.where(a > 16); y0, y1, x0, x1 = max(0, ys.min() - 2), min(960, ys.max() + 3), max(0, xs.min() - 2), min(960, xs.max() + 3); out[f'{s}{j}'] = (Image.fromarray(f[y0:y1, x0:x1]), k, (fx - x0) / (x1 - x0), (fy - y0) / (y1 - y0), s)
    return v, out, at, like
def pack(v, out, tone): # tone: colour, brightness, blacks and the crispness of the ink, brought to those of the drawings
    P, total = {}, 0
    for sheet, sets in (('move', ('go', 'run', 'stop')), ('stab', ('rest', 'k'))):
        L = [(n, im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS), fx, fy, im) for n, (im, k, fx, fy, s) in out.items() if s in sets]; W, x, y, row, at, pad = 2048, 0, 0, 0, {}, 6
        for n, q, *_ in sorted(L, key=lambda t: -t[1].height):
            if x + q.width + 2 * pad > W: x, y, row = 0, y + row, 0
            at[n] = (x + pad, y + pad); x += q.width + 2 * pad; row = max(row, q.height + 2 * pad)
        H = y + row; S = Image.new('RGBA', (W, H))
        for n, q, *_ in L: S.paste(q, at[n])
        a = np.asarray(S).astype(np.float32); c = a[..., :3]; g = c.mean(2, keepdims=True); c = g + (c - g) * tone[0]; w = np.maximum(a[..., 3:], 1) / 255; soft = nd.gaussian_filter(c * w, (1.1, 1.1, 0)) / np.maximum(nd.gaussian_filter(w, (1.1, 1.1, 0)), .05); c = np.clip((c + (c - soft) * tone[3] - tone[2]) * tone[1], 0, 255); S = Image.fromarray(np.dstack([c, a[..., 3]]).astype('uint8'))
        name = f'rogue-{v}-{sheet}'; S.save(f'public/film/{name}.avif', quality=60, speed=6); S.resize((round(W * .6), round(H * .6)), Image.LANCZOS).save(f'public/film/small/{name}.avif', quality=58, speed=6); total += W * H
        for n, q, fx, fy, im in L: P[f'film-{v}-{n}'] = ['film/' + name, round(at[n][0] / W, 5), round(at[n][1] / H, 5), round(q.width / W, 5), round(q.height / H, 5), im.width, im.height, round(fx, 4), round(fy, 4)]
    return P, total
if __name__ == '__main__':
    os.makedirs('public/film/small', exist_ok=True); V = [int(v) for v in PICK['clips']]
    with ProcessPoolExecutor(4) as ex: R = list(ex.map(side, V)); T = list(ex.map(pack, [r[0] for r in R], [r[1] for r in R], [PICK['tone']] * len(R)))
    P = {k: v for p, _ in T for k, v in p.items()}; json.dump(P, open('src/drawn/film-poses.json', 'w'))
    for v, o, at, like in R: print(v, 'late by', at[24] - 24, at[60] - 60, at[98] - 98, 'like the dummy: run', round(np.mean(like[25:70]), 2), 'stab', round(np.mean(like[88:121]), 2), 'worst', round(min(like[7:121]), 2), 'at', int(np.argmin(like[7:121])) + 7)
    big = sum(os.path.getsize('public/film/' + f) for f in os.listdir('public/film') if f.endswith('.avif')); sm = sum(os.path.getsize('public/film/small/' + f) for f in os.listdir('public/film/small')); print(len(P), 'frames', big // 1000, 'kB, small', sm // 1000, 'kB, in graphics memory', round(sum(t for _, t in T) * 4 * 1.33 / 1e6), 'MB, small', round(sum(t for _, t in T) * .36 * 4 * 1.33 / 1e6), 'MB')
    if len(sys.argv) > 2:
        for part, l in (('run', ['go0', 'go3', 'go6'] + [f'run{i}' for i in range(15)] + ['stop0', 'stop4', 'stop8', 'stop14']), ('k', ['rest0'] + [f'k{i}' for i in range(29)])):
            C = 118 if part == 'run' else 104; row = 1 if part == 'run' else 2; per = -(-len(l) // row); W = Image.new('RGB', (C * per, C * row * len(R)), (96, 78, 74)); z = C / 900
            for r, (v, o, *_ ) in enumerate(R):
                for i, n in enumerate(l): im, k, fx, fy, s = o[n]; q = im.resize((max(1, int(im.width * z)), max(1, int(im.height * z))), Image.LANCZOS); W.paste(q, (int(i % per * C + C * .55 - fx * q.width), int((r * row + i // per) * C + C * .90 - fy * q.height)), q)
            W.save(sys.argv[2].replace('.jpg', f'-{part}.jpg'), quality=90)
