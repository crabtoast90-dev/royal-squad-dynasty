# The 3D models from the part pictures.   python3 -I tools/fight3d/models.py <class> <part,part> > jobs.json    body and head get front, left side and back; the rest one picture
import json, os, sys
FACES = dict(body=42000, head=16000, paul=7000, weapon=7000, extra=9000, hat=9000)
c, parts = sys.argv[1:3]; d, out = f'hero/fight3d/{c}/', []
for p in parts.split(','):
    many = os.path.exists(f'{d}{p}-back.png'); im = [f'file:{d}{p}{v}.png' for v in ('', '-left', '-back')]
    out.append(dict(ep='tripo3d/h3.5/' + ('multiview-to-3d' if many else 'image-to-3d'), input=dict(**(dict(image_urls=im) if many else dict(image_url=im[0])), face_limit=FACES[p], texture_quality='standard', geometry_quality='standard'), out=f'{d}raw-{p}', note=f'{c}, 3D model of the {p}', max=.4))
print(json.dumps(out))
