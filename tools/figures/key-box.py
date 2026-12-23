# Cuts a drawn figure from its flat green background and crops it: python3 -I tools/figures/key-box.py in.png out.webp x y w h
# x y w h: the part to keep, in the picture's own pixels; it is resized to a figure's 640 x 935.
import sys
import numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)
bg = np.median(a[:40].reshape(-1, 3), 0); over = a[..., 1] - np.maximum(a[..., 0], a[..., 2])
al = 1 - np.clip((over - 6) / ((bg[1] - max(bg[0], bg[2])) * .8), 0, 1)
c = (a - bg * (1 - al[..., None])) / np.maximum(al[..., None], .05); c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]))
x, y, w, h = map(int, sys.argv[3:7])
Image.fromarray(np.dstack([np.clip(c, 0, 255), al * 255]).astype('uint8')).crop((x, y, x + w, y + h)).resize((640, 935), Image.LANCZOS).save(sys.argv[2], quality=88)
