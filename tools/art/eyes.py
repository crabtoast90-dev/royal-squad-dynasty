# The cut-in's eyes: four people to a picture, each a wide band, painted from their portraits.   python3 -I tools/art/eyes.py <sheet number> portrait portrait portrait portrait > jobs.json ;   ... eyes.py cut <sheet number>  cuts a finished sheet
import json, sys
from PIL import Image
import os
N = 'hero/art/eyes/sheets.json'; S = json.load(open(N)) if os.path.exists(N) else {}
P = '''The reference picture shows four adult people side by side. Paint a sheet of exactly four wide horizontal bands stacked on top of each other, each band exactly the full width of the picture and exactly one quarter of its height, touching each other with no gap, no border and no line. Band 1 (top) is the first person from the left, band 2 the second, band 3 the third, band 4 (bottom) the fourth.
Each band is an EXTREME close-up of that person's eyes at the instant before a killing blow: the crop runs from the middle of the forehead to the bridge of the nose, the two eyes sit in the horizontal centre of the band, level, fierce, narrowed, looking straight at the viewer, each eye about a tenth of the picture wide. Keep that person exactly recognisable: eye colour and shape, eyebrows, skin tone, hair colour and fringe, scars, glasses if worn, age. Everyone wears the same ragged deep crimson hood pulled up, its torn cloth filling the left and right ends of the band, hair whipping out from under it. A curved steel dagger blade held flat in front of the cheek catches a white glint in the lower right of the band.
Style: painted anime at the highest level, confident ink lines, hard dramatic light, visible brush strokes, dark crimson and black background with horizontal speed strokes. No text, no letters.'''
def sheet(n, who):
    W = Image.new('RGB', (560 * 4, 818), 'white')
    for i, w in enumerate(who): W.paste(Image.open(f'public/portraits/{w}.webp').convert('RGB').resize((560, 818)), (i * 560, 0))
    W.save(f'hero/art/eyes/ref-{n}.jpg', quality=92); S[n] = who
    return dict(ep='openai/gpt-image-2.6/sunburst/edit', input=dict(prompt=P, image_urls=[f'file:hero/art/eyes/ref-{n}.jpg'], image_size={'width': 2560, 'height': 1440}, quality='xhigh', reasoning_effort='high', output_format='png'), out=f'hero/art/eyes/sheet-{n}', note=f'cut-in eyes, sheet {n}', max=.2)
if sys.argv[1] == 'cut':
    os.makedirs('public/fight3d/eyes', exist_ok=True)
    for n in sys.argv[2:]:
        im = Image.open(f'hero/art/eyes/sheet-{n}.webp').convert('RGB')
        for i, w in enumerate(S[n]): # fire-m1: a strand of the neighbour's blue hair is cropped away
            im.crop((0 if w != 'fire-m1' else 330, i * 360 + (4 if w != 'fire-m1' else 49), 2560 if w != 'fire-m1' else 2230, i * 360 + (356 if w != 'fire-m1' else 310))).resize((1920, 264), Image.LANCZOS).save(f'public/fight3d/eyes/{w}.webp', quality=82)
else:
    a = sys.argv[1:]; print(json.dumps([sheet(a[i], a[i + 1:i + 5]) for i in range(0, len(a), 5)])); json.dump(S, open(N, 'w'), indent=0)
