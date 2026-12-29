# Posed mannequins, eight to a sheet, seen by the game's camera: the picture model copies the limbs, so that a run is a real cycle and the three views agree.   python3 -I tools/art/guide.py  (writes hero/art/drawn/guide-<run|walk|crawl>-<front|side|back>.jpg)
import numpy as np
from PIL import Image, ImageDraw
W, H, C = 2560, 1440, 640
r = np.radians
# a pose: lean of the body, then hip and knee (degrees, forward and bent are positive) and shoulder and elbow, each left, right; how far off the ground
def flip(p): return (p[0], *[p[i] for i in (2, 1)], *[p[i] for i in (4, 3)], *[p[i] for i in (6, 5)], *[p[i] for i in (8, 7)], p[9])
#         lean  hipL hipR kneeL kneeR shL shR elL elR air
RUN3 = [(24, 52, -28, 18, 55, -45, 40, 70, 85, 0), (28, 8, 28, 42, 118, -5, 5, 80, 80, 0), (26, -38, 78, 14, 88, 45, -50, 80, 60, .16)]
WALK3 = [(10, 30, -24, 6, 14, 0, 0, 0, 0, 0), (13, 10, 6, 26, 62, 0, 0, 0, 0, 0), (9, -8, 42, 4, 58, 0, 0, 0, 0, 0)]
SETS = {
 'run-front': [(48, 88, -30, 105, 8, -70, 55, 30, 90, 0)] + RUN3 + [flip(p) for p in RUN3] + [(-16, 62, 46, 6, 112, -60, 35, 30, 60, 0)],
 'walk-front': [(26, 40, -22, 60, 8, 0, 0, 0, 0, 0)] + WALK3 + [flip(p) for p in WALK3] + [(-8, 34, -4, 6, 34, 0, 0, 0, 0, 0)],
}
SETS['run-back'], SETS['walk-back'] = SETS['run-front'], SETS['walk-front']
SETS['run-side'] = [(14, 30, -22, 42, 34, -30, 25, 50, 70, 0)] + SETS['run-front'][1:]; SETS['walk-side'] = [(6, 16, -14, 14, 10, 0, 0, 0, 0, 0)] + SETS['walk-front'][1:]
YAW = {'front': (-.707, .707), 'side': (-1, 0), 'back': (.707, -.707)} # which way the body faces: right, towards the viewer
def draw(name):
    kind, view = name.split('-'); big = kind == 'walk'; im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im); f = np.array([YAW[view][0], 0, YAW[view][1]]); left = np.array([f[2], 0, -f[0]]); up = np.array([0, 1., 0]); s, c = np.sin(r(25)), np.cos(r(25)); S = 300 if not big else 268
    for i, p in enumerate(SETS[name]):
        lean, hl, hr, kl, kr, sl, sr, el, er, air = p; thigh, shin, foot, tor, uarm, farm = (.47, .46, .15, .55, .29, .30) if not big else (.36, .34, .20, .62, .34, .34); wh, ws = (.10, .19) if not big else (.20, .36)
        J, seg = {}, []; di = lambda a: -up * np.cos(r(a)) + f * np.sin(r(a)) # a limb hanging, swung forward by a
        for n, h, k, sd in (('L', hl, kl, 1), ('R', hr, kr, -1)):
            hip = left * wh * sd; knee = hip + di(h) * thigh; ank = knee + di(h - k) * shin; toe = ank + di(h - k + 78) * foot; J[n] = (hip, knee, ank, toe)
        low = min(min(v[1] for v in J[n]) for n in 'LR'); y = up * (air - low)
        chest = up * np.cos(r(lean)) * tor + f * np.sin(r(lean)) * tor; neck = chest + (up * np.cos(r(lean)) + f * np.sin(r(lean))) * .08; head = chest + (up + f * .25) * (.24 if not big else .20)
        B, O, G = (40, 90, 220), (235, 120, 20), (150, 150, 155)
        for n, col in (('L', B), ('R', O)): a, b, e, t = J[n]; w = .075 if not big else .12; seg += [(a, b, w, col), (b, e, w * .8, col), (e, t, w * .7, col)]
        seg += [(np.zeros(3), chest, .13 if not big else .27, G), (chest + left * ws, chest - left * ws, .07 if not big else .13, G), (chest, neck, .05, G), (head, head + up * .01, .125 if not big else .2, G), (head, head + f * (.17 if not big else .26), .04, (60, 60, 60))]
        for n, sh, elb, sd, col in (('L', sl, el, 1, B), ('R', sr, er, -1, O)):
            a = chest + left * ws * sd
            if big: grip = chest * .55 + f * .42 - left * (.14 if sd > 0 else -.04) + up * (.1 if sd > 0 else -.12); b = (a + grip) / 2 + left * .16 * sd - up * .1; seg += [(a, b, .09, col), (b, grip, .08, col)]
            else: b = a + di(sh) * uarm; e = b + di(sh + elb) * farm; seg += [(a, b, .05, col), (b, e, .042, col)]
        if big: a = chest * .45 + f * .5 + left * .1; b = chest + up * .52 - left * .52 - f * .35; seg += [(a, b, .035, (90, 60, 40)), (b, b + (b - a) * .16, .22, (90, 60, 40))]
        cx, cy = i % 4 * C + C / 2, i // 4 * 720 + 640; pr = lambda q: ((q := q + y) @ np.array([1, 0, 0]) * S * 1.0 + cx, cy - (q[1] * c - q[2] * s) * S, q[2] * c + q[1] * s)
        mid = (min(pr(a)[0] for a, *_ in seg) + max(pr(a)[0] for a, *_ in seg)) / 2 - cx
        for a, b, w, col in sorted(seg, key=lambda t: pr((t[0] + t[1]) / 2)[2]):
            (x0, y0, z0), (x1, y1, z1) = pr(a), pr(b); k = np.clip(.95 + .5 * (z0 + z1) / 2, .55, 1.15)
            for grow, q in ((5, (20, 20, 20)), (0, tuple(int(min(255, v * k)) for v in col))):
                R = w * S + grow
                for t in np.linspace(0, 1, 26): x, yy = x0 + (x1 - x0) * t - mid, y0 + (y1 - y0) * t; d.ellipse((x - R, yy - R, x + R, yy + R), fill=q)
        for j in range(24): pass
    im.resize((1536, 864), Image.LANCZOS).save(f'hero/art/drawn/guide-{name}.jpg', quality=90)
# the Wick: six legs that step in two threes (blue, orange), two raised blades
def spider(view):
    im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im); f = np.array([YAW[view][0], 0, YAW[view][1]]); left = np.array([f[2], 0, -f[0]]); up = np.array([0, 1., 0]); s, c = np.sin(r(25)), np.cos(r(25)); S = 270
    for i in range(8):
        go, stop = i == 0, i == 7; ph = (i - 1) / 6; y = {True: .44}.get(go, .40 if stop else .56 + .07 * abs(np.sin(2 * np.pi * ph))); tip = -.22 if go else .20 if stop else -.07; body = up * y + f * (-.14 if go else -.20 if stop else 0); seg = []
        if view == 'side' and go: y, tip, body = .52, 0, up * .52
        for sd in (1, -1):
            for j, an in enumerate((34, 90, 146)):
                three = (j + (sd < 0)) % 2; p = (ph + three / 2) % 1; reach, lift = (.34 * (1 - 4 * p), 0) if p < .5 else (.34 * (4 * p - 3), .26 * np.sin(2 * np.pi * (p - .5)))
                if go: reach, lift = (-.30, 0) if view != 'side' else (0, 0)
                if stop: reach, lift = (.34 if j == 0 else .16), 0
                o = f * np.cos(r(an)) + left * sd * np.sin(r(an)); hip = body + o * .20; foot = o * .74 + f * reach + up * lift; knee = (hip + foot) / 2 + up * (.40 + lift * .5) + o * .10; col = (235, 120, 20) if three else (40, 90, 220); seg += [(hip, knee, .05, col), (knee, foot, .036, col)]
        G = (150, 150, 155); ax = up + f * -tip; seg += [(body, body + ax * .10, .22, G), (body + ax * .30, body + ax * .36, .13, G), (body + f * .22, body + f * .24, .05, (60, 60, 60))]
        for sd in (1, -1): a = body + left * .2 * sd + ax * .1; b = a + left * .30 * sd + up * .42 + f * tip * -.5; e = b - left * .10 * sd + f * .34 + up * .22; seg += [(a, b, .045, G), (b, e, .035, (200, 60, 60))]
        cx, cy = i % 4 * C + C / 2, i // 4 * 720 + 560; pr = lambda q: (q[0] * S + cx, cy - (q[1] * c - q[2] * s) * S, q[2] * c + q[1] * s)
        for a, b, w, col in sorted(seg, key=lambda t: pr((t[0] + t[1]) / 2)[2]):
            (x0, y0, z0), (x1, y1, z1) = pr(a), pr(b); k = np.clip(.95 + .4 * (z0 + z1) / 2, .55, 1.15)
            for grow, q in ((5, (20, 20, 20)), (0, tuple(int(min(255, v * k)) for v in col))):
                R = w * S + grow
                for t in np.linspace(0, 1, 26): x, yy = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t; d.ellipse((x - R, yy - R, x + R, yy + R), fill=q)
    im.resize((1536, 864), Image.LANCZOS).save(f'hero/art/drawn/guide-crawl-{view}.jpg', quality=90)
if __name__ == '__main__':
    for n in SETS: draw(n)
    for v in YAW: spider(v)
