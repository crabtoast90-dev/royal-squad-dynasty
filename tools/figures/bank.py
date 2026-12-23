# From a finished portrait of Brian's bank (832x1216, plain gradient background) and its rough cut-out to the two pictures the game uses.
#   python3 -I tools/figures/bank.py folder name [name ...]     reads folder/NAME.png and folder/NAME-cut.png (@imgly/background-removal-node, tool only)
# The rough cut-out goes see-through on white jackets: below the chin, whatever the background cannot reach without crossing the drawn outline is solid.
# Hair that runs off the top of the picture is rounded off, by stretching its last rows upward into a dome.
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
EDGES = {'pharos-01': (1, 1, .47), 'pharos-03': (1, 1, .56), 'pharos-05': (.8, .62, .52), 'pharos-06': (.6, .62, .5), 'pharos-07': (.58, .52, .5), 'pharos-08': (.61, .6, .57), 'pharos-10': (.5, .5, .5),
         'pharos-11': (.52, .52, .4), 'pharos-12': (.66, .8, .58), 'pharos-13': (.9, .9, .53), 'pharos-14': (1, 1, .5), 'pharos-15': (.58, .58, .5), 'pharos-16': (1, 1, .53), 'pharos-17': (.6, .6, .53), 'pharos-18': (1, 1, .48), 'pharos-19': (1, 1, .4), 'pharos-20': (.95, .52, .33)}
HOLES = {'pharos-06': [(700, 1130)], 'pharos-11': [(140, 1190), (690, 1195)], 'pharos-10': [(110, 1180), (715, 1180)]}
for name in sys.argv[2:]:
    a = np.asarray(Image.open(f'{sys.argv[1]}/{name}.png').convert('RGB')).astype(float); H, W, _ = a.shape
    al = np.asarray(Image.open(f'{sys.argv[1]}/{name}-cut.png').convert('RGBA'))[..., 3] / 255.
    left, right, chin0 = EDGES.get(name, (.5, .5, .5)) # how far down each side of the picture is still background, and where the jacket begins
    def strip(xs, lim, far):
        r = np.full((H, 3), np.nan)
        for y in range(H):
            m = al[y] < .02; k = np.zeros(W, bool); k[xs] = True
            if y > H * .3: m &= k & (y < H * lim)
            if m.sum() > 8: r[y] = np.median(a[y][m], 0)
        ok = np.nonzero(~np.isnan(r[:, 0]))[0]; ok = ok[ok < H * max(lim, .3)]
        return np.stack([ndimage.gaussian_filter1d(np.interp(np.arange(H), ok, r[ok, c]), 5) for c in range(3)], 1), len(ok) and ok.max()
    (bl, nl), (br, nr) = strip(slice(0, 40), left, 0), strip(slice(W - 40, W), right, 0)
    bl[nl:] = br[nl:] if nr > nl else bl[nl:]; br[nr:] = bl[nr:] if nl > nr else br[nr:]
    x = np.linspace(0, 1, W)[None, :, None]; bg = bl[:, None] * (1 - x) + br[:, None] * x
    like = np.abs(a - bg).max(2) < 15
    lab, n = ndimage.label(like); sm = np.zeros((H, W), bool); sm[: int(H * left), :6] = True; sm[: int(H * right), -6:] = True; sm[:4] = al[:4] < .02
    for px, py in HOLES.get(name, []): sm[py - 3:py + 3, px - 3:px + 3] = True
    cnt = np.bincount(lab[sm & like], minlength=n + 1); cnt[0] = 0; out = (cnt > 3)[lab]
    for px, py in HOLES.get(name, []): # shut-in background: by its own color
        l2, _ = ndimage.label(np.abs(a - np.median(a[py - 3:py + 3, px - 3:px + 3].reshape(-1, 3), 0)).max(2) < 14); out |= l2 == l2[py, px]
    out = ndimage.binary_dilation(out, iterations=1)
    solid = ndimage.binary_opening(~out, iterations=2); chin = np.clip((np.arange(H)[:, None] - H * chin0) / (H * .02), 0, 1)
    # shut-in background (between arm and body): rough cut says gone, colour says background, and it is not part of a jacket's white (which is lit unevenly)
    al = np.where(out, np.minimum(al, 1), np.maximum(al, solid * chin)); al = np.where(ndimage.binary_erosion(out, iterations=2), 0, al)
    al = np.clip((al - .08) / .84, 0, 1)
    c = (a - bg * (1 - al[..., None])) / np.maximum(al[..., None], .1); c = np.where(al[..., None] > .97, a, np.clip(c, 0, 255))
    P = 70; big = np.zeros((H + P, W, 4)); big[P:, :, :3] = c; big[P:, :, 3] = al * 255
    top = np.nonzero(al[2] > .5)[0]
    if len(top) > 40:
        x0, x1 = top.min(), top.max(); mid, r = (x0 + x1) / 2, (x1 - x0) / 2 + 1; Z = 170; src = big.copy()
        for x in range(x0, x1 + 1):
            up = min(P - 4, r * .33) * np.sqrt(max(0, 1 - ((x - mid) / r) ** 2)); ys = np.arange(P + Z)
            f = P + (ys - (P - up)) * Z / (Z + up)
            for k in range(4): big[: P + Z, x, k] = np.where(f < P, 0, np.interp(f, np.arange(P, H + P), src[P:, x, k]))
            big[max(0, int(P - up) - 1): int(P - up) + 3, x, :3] *= .35
    im = Image.fromarray(big.astype('uint8'), 'RGBA'); hh, ww = big.shape[:2]
    t = np.nonzero((big[..., 3] > 128).any(1))[0].min(); y0 = max(0, t - 30); ch = hh - y0; cw = ch * 640 / 935
    if cw > W: cw = W; ch = cw * 935 / 640
    box = ((W - cw) / 2, y0, (W + cw) / 2, y0 + ch)
    im.resize((640, 935), Image.LANCZOS, box=box).save(f'{ROOT}/public/figures/{name}.webp', quality=86)
    g = np.linspace(0, 1, 818)[:, None, None]; sky = np.array([150, 166, 184]) * (1 - g) + np.array([226, 230, 235]) * g
    p = Image.fromarray(np.broadcast_to(sky, (818, 560, 3)).astype('uint8')).convert('RGBA'); p.alpha_composite(im.resize((560, 818), Image.LANCZOS, box=box)); p.convert('RGB').save(f'{ROOT}/public/portraits/{name}.webp', quality=84)
