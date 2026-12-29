# Cuts the sheets of the drawn castle fight apart and packs each sheet's drawings close together into public/drawn/<sheet>.avif, with where each lies and stands in src/drawn/poses.json.   python3 -I tools/art/drawn_pack.py [contact.jpg [name ... [--only]]]   (--only packs just the sheets whose names begin so)
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance
from scipy import ndimage as nd
O, P0, K, PAD = 'hero/art/drawn/', 'hero/art/paper/', .72, 8
BASE = 'ready - - - - hurt down won'.split() # the four in between were the first, simpler run
ACT = {'knight': 'coil high smear hit through spin spun stand', 'paladin': 'coil high smear hit through call bring bless', 'rogue': 'stab1 stab2 stab3 stab4 cross1 cross2 cross3 cross4', 'hunter': 'nock half full loose after great recoil sky', 'mage': 'spark whirl hurl after call slam gather sweep', 'priest': 'spark whirl hurl after gather open bless land'}
S = {}
for w in ACT:
    for side in ('front', 'back'):
        if w != 'rogue': S[f'{w}-{side}'] = (O, [f'{w}-{side[0]}-{x}' for x in BASE])
        S[f'{w}-act-{side}'] = (O, [f'{w}-{side[0]}-{x}' for x in ACT[w].split()])
for side in ('front', 'back'):
    S[f'rogue-{side}-a'] = (P0, [f'rogue-{side[0]}-{x}' for x in ('ready', '-', '-', '-', 'leap', 'hurt')]); S[f'rogue-{side}-b'] = (P0, [f'rogue-{side[0]}-{x}' for x in ('fade', 'land', '-', 'down', '-', 'won')]); S[f'rogue-mid-{side}'] = (P0, [f'rogue-{side[0]}-{x}' for x in ('-', '-', '-', '-', 'through', 'rise')])
    for w in ('toller', 'wick', 'warlord'): S[f'{w}-{side}'] = (O, [f'{w}-{side[0]}-{x}' for x in ('ready', 'run1', 'run3', 'hold', 'high', 'smear', 'hit', 'hurt')])
RUN, SIDE = 'go r1 r2 r3 r4 r5 r6 stop', {'rogue': 'stab1 stab2 stab3 stab4 leap land hurt guard', 'toller': 'hold high smear hit lift hurt down stand'}
for w in ('knight', 'paladin', 'rogue', 'rogue2', 'hunter', 'mage', 'priest', 'toller', 'warlord', 'wick'):
    for v in ('front', 'back', 'side'): S[f'{w}-run-{v}'] = (O, [f'{w}-{v[0]}-{x}' for x in (RUN if v != 'side' else RUN.replace('go', 'ready')).split()])
    if w in SIDE or w in ACT or w == 'rogue2': S[f'{w}-act-side'] = (O, [f'{w}-s-{x}' for x in (SIDE.get(w) or (SIDE['rogue'] if w == 'rogue2' else ACT[w])).split()])
for side in ('front', 'back'): S[f'rogue2-{side}'] = (O, [f'rogue2-{side[0]}-{x}' for x in 'ready leap land through rise hurt down won'.split()]); S[f'rogue2-act-{side}'] = (O, [f'rogue2-{side[0]}-{x}' for x in ACT['rogue'].split()])
for f in ('arcane', 'wind', 'steel', 'holy', 'nova', 'dark'): S['fx-' + f] = (O, [f'fx-{f}{i}' for i in range(1, 9)])
S['fx-shots2'] = (O, 'fx-comet fx-arrow fx-hawk fx-light fx-zap1 fx-zap2 fx-sun fx-moon'.split()); S['fx-fire'] = (P0, [f'fx-fire{i}' for i in range(1, 7)]); S['fx-shots'] = (P0, '- - - - - - fx-circle fx-scorch'.split())
S['props'] = (P0, 'stump pillar - candles statue banner'.split()); S['props2'] = (O, 'gate shut cage freed arch spears'.split())
HAND = json.load(open('tools/art/drawn-feet.json')) # by hand: "name": [x, y] as a share of the drawing; "sheet": how much larger it was drawn than the others of the same figure; "flip": drawn the wrong way round; "color": how much stronger and brighter a paler sheet is made, so that nobody changes colour between two drawings; "near": sheets where two drawings nearly touch; "same": a drawing that came out wrong, and the one shown in its place
src = lambda d, n: Image.open(next(p for p in (f'{d}{n}.png', f'{d}{n}.webp') if os.path.exists(p))).convert('RGBA')
S = {s: v for s, v in S.items() if any(os.path.exists(f'{v[0]}{s}{e}') for e in ('.png', '.webp'))}
os.makedirs('public/drawn/small', exist_ok=True); os.makedirs('src/drawn', exist_ok=True); want = sys.argv[2:]
def cut(job):
    s, (d, names) = job
    im = src(d, s); c = HAND['color'].get(s)
    if c: al = im.getchannel('A'); im = ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(c[0])).enhance(c[1]).convert('RGBA'); im.putalpha(al)
    A = np.asarray(im)[..., 3]; h, w = A.shape; N = 4 if len(names) == 8 else 3; lab, k = nd.label(nd.binary_dilation(A > 24, iterations=3) if s not in HAND['near'] else A > 90); c = nd.center_of_mass(A > 24, lab, range(1, k + 1)); cell = np.zeros(k + 1, int) - 1
    for i, (y, x) in enumerate(c): cell[i + 1] = int(y // (h / 2)) * N + int(x // (w / N))
    own = cell[lab]; Y, X = np.mgrid[:h, :w]; mine = (Y // (h // 2)) * N + np.minimum(X * N // w, N - 1)
    for j, o in enumerate(nd.find_objects(lab)): # two drawings that touch: cut between their cells
        if o and (o[1].stop - o[1].start > 1.25 * w / N or o[0].stop - o[0].start > 1.15 * h / 2): own = np.where(lab == j + 1, mine, own)
    out, shown = {}, []; L = []; z = HAND['sheet'].get(s, 1)
    for i, n in enumerate(names):
        if n.endswith('-'): continue
        a = np.asarray(im).copy(); a[..., 3] = np.where(own == i, A, 0)
        if n in HAND['fade']: top = np.where(own == i)[0].min(); a[..., 3] = (a[..., 3] * np.clip((np.arange(h) - top) / 230, 0, 1)[:, None] ** 1.3).astype('uint8')
        ys, xs = np.where(a[..., 3] > 24); y0, y1, x0, x1 = max(0, ys.min() - 2), min(h, ys.max() + 3), max(0, xs.min() - 2), min(w, xs.max() + 3); p = Image.fromarray(a[y0:y1, x0:x1])
        if n in HAND['flip']: p = p.transpose(Image.FLIP_LEFT_RIGHT)
        M = np.asarray(p)[..., 3] > 128
        if n.startswith('fx-'): # an effect keeps its place in its cell, so that the frames sit on each other
            C = i % N * w / N + w / N / 2, i // N * h / 2 + h / 4; f = [(C[0] - x0) / p.width, (C[1] - y0) / p.height]
            if n[3:7] in ('holy', 'fire'): f[1] = .93
        else: b = M[int(M.shape[0] * .3):int(M.shape[0] * .8)]; f = [float(np.median(np.where(b)[1])) / M.shape[1], .94]
        f = HAND['feet'].get(n, f); L.append((n, p.resize((max(1, round(p.width * K / z)), max(1, round(p.height * K / z))), Image.LANCZOS), f)); shown.append((s, n, p, f, z))
    W, x, y, row, at = 2048, 0, 0, 0, {}
    for n, q, f in sorted(L, key=lambda t: -t[1].height):
        if x + q.width + 2 * PAD > W: x, y, row = 0, y + row, 0
        at[n] = (x + PAD, y + PAD); x += q.width + 2 * PAD; row = max(row, q.height + 2 * PAD)
    H = y + row; W = max(at[n][0] + q.width + PAD for n, q, f in L); sheet = Image.new('RGBA', (W, H))
    for n, q, f in L: sheet.paste(q, at[n]); out[n] = [s, round(at[n][0] / W, 5), round(at[n][1] / H, 5), round(q.width / W, 5), round(q.height / H, 5), round(q.width / K), round(q.height / K), round(f[0], 3), round(f[1], 3)]
    sheet.save(f'public/drawn/{s}.avif', quality=62, speed=6); sheet.resize((round(W * .6), round(H * .6)), Image.LANCZOS).save(f'public/drawn/small/{s}.avif', quality=60, speed=6)
    return out, shown
if '--only' in want: want.remove('--only'); S = {k: v for k, v in S.items() if k.startswith(tuple(want))}; old = json.load(open('src/drawn/poses.json'))
else: old = {}
with ProcessPoolExecutor(4) as pool: R = list(pool.map(cut, list(S.items())))
out = {k: v for o, _ in R for k, v in o.items()}; shown = [x for _, l in R for x in l]
was = dict(out)
for a, b in HAND['same'].items():
    if a in was: out[a] = was[b]
out = old | out
json.dump(out, open('src/drawn/poses.json', 'w')); [Image.open(f'{P0}{n}.webp').convert('RGB').resize(z, Image.LANCZOS).save(f'public/drawn/{n}.avif', quality=66) for n, z in (('floor', (1400, 1400)), ('far', (1920, 1080)))]; print(len(out), 'drawings', len(S), 'sheets', sum(os.path.getsize('public/drawn/' + f) for f in os.listdir('public/drawn') if f.endswith('.avif')) // 1000, 'kB')
if len(sys.argv) > 1:
    shown = [x for x in shown if not want or x[0].startswith(tuple(want))]; C = 230; W = Image.new('RGB', (8 * C, -(-len(shown) // 8) * C), (205, 195, 180)); d = ImageDraw.Draw(W)
    for i, (s, n, p, f, z) in enumerate(shown):
        k = .33 / z; q = p.resize((int(p.width * k), int(p.height * k))); X, Y = i % 8 * C + C // 2, i // 8 * C + 200; W.paste(q, (int(X - f[0] * q.width), int(Y - f[1] * q.height)), q); d.line((X - 14, Y, X + 14, Y), fill=(0, 90, 255), width=2); d.line((X, Y - 16, X, Y + 8), fill=(0, 90, 255), width=2); d.text((i % 8 * C + 3, Y + 16), n, fill=(0, 0, 0))
    W.save(sys.argv[1], quality=88)
