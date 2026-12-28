# The portraits on the timeline and the figures of the start page, cut from the "ready" drawings of the drawn castle fight.   python3 -I tools/art/drawn_faces.py
import json
from PIL import Image
P = json.load(open('src/drawn/poses.json'))
AT = {'knight': (175, 40, 84, '#7a2418'), 'paladin': (136, 40, 86, '#8a6a24'), 'rogue': (160, 72, 100, '#7a1026'), 'rogue2': (178, 52, 92, '#5a1424'), 'hunter': (174, 44, 86, '#35521f'), 'mage': (148, 86, 92, '#43246e'), 'priest': (124, 66, 88, '#2f5a80'), 'wick': (150, 105, 200, '#4a0f0c'), 'toller': (132, 100, 130, '#4a0f0c'), 'warlord': (175, 72, 150, '#5a1408')} # middle, width (the drawing 300 wide), color behind
for n, (x, y, w, c) in AT.items():
    p = P[f'{n}-f-ready']; s = Image.open(f'public/drawn/{p[0]}.avif').convert('RGBA'); W, H = s.size; q = s.crop((round(p[1] * W), round(p[2] * H), round((p[1] + p[3]) * W), round((p[2] + p[4]) * H))); k = q.width / 300 if n != 'priest' else q.height / 440
    f = q.crop(tuple(round(v * k) for v in (x - w / 2, y - w / 2, x + w / 2, y + w / 2))).resize((160, 160), Image.LANCZOS); b = Image.new('RGBA', (160, 160), c); b.alpha_composite(f); b.convert('RGB').save(f'public/drawn/face-{n}.webp', quality=86)
    if n not in ('wick', 'toller', 'warlord'): q.thumbnail((420, 420), Image.LANCZOS); q.save(f'public/drawn/card-{n}.webp', quality=84)
