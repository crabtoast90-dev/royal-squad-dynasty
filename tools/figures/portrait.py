# From a portrait drawn on flat green (art/new-*.webp) to the two pictures the game uses:
#   public/portraits/NAME.webp (560x818, on a soft grey-blue sky like Brian's bank) and public/figures/NAME.webp (640x935, cut out).
#   python3 -I tools/figures/portrait.py art/new-fire-f1.webp [more.webp ...]
# Heads are brought to about the same size and height, measured from the top of the hair.
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
for path in sys.argv[1:]:
    name = os.path.basename(path).rsplit('.', 1)[0].replace('new-', '')
    a = np.asarray(Image.open(path).convert('RGB')).astype(float)
    bg = np.median(a[:40].reshape(-1, 3), 0); over = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
    al = 1 - np.clip((over - 6) / ((bg[1] - max(bg[0], bg[2])) * .8), 0, 1)
    lab, n = ndimage.label(al > .3); big = 1 + np.argmax(ndimage.sum(al > .3, lab, range(1, n + 1))); al *= ndimage.binary_dilation(lab == big, iterations=2)
    c = (a - bg * (1 - al[..., None])) / np.maximum(al[..., None], .05); c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]) + 2)
    im = Image.fromarray(np.dstack([np.clip(c, 0, 255), al * 255]).astype('uint8'), 'RGBA')
    ys, xs = np.nonzero(al > .5); top = ys.min(); h, w = al.shape
    # zoom so the picture fills the frame from just above the hair to the waist, whatever the drawing left empty
    room = int(h * .035); y0 = max(0, top - room); ch = h - y0; cw = ch * 640 / 935
    if cw > w: cw = w; ch = cw * 935 / 640
    head = xs[ys < top + h * .16]; mid = (head.min() + head.max()) / 2 * .5 + (xs.min() + xs.max()) / 2 * .5
    x0 = min(max(0, mid - cw / 2), w - cw); box = (x0, y0, x0 + cw, y0 + ch)
    fig = im.resize((640, 935), Image.LANCZOS, box=box); fig.save(f'{ROOT}/public/figures/{name}.webp', quality=86)
    t = np.linspace(0, 1, 818)[:, None, None]; sky = np.array([150, 166, 184]) * (1 - t) + np.array([226, 230, 235]) * t
    p = Image.fromarray(np.broadcast_to(sky, (818, 560, 3)).astype('uint8')).convert('RGBA'); p.alpha_composite(im.resize((560, 818), Image.LANCZOS, box=box)); p.convert('RGB').save(f'{ROOT}/public/portraits/{name}.webp', quality=84)
