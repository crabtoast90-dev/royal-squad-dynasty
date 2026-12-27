"""Small copies of the paid files, so all of them fit in the repository: raw models as .npz with their colour picture (2048) as .webp, pictures as .webp. Removes the big originals once the copy reads back.   python3 tools/fight3d/archive.py <class>"""
import glob, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glb import load
d = f'hero/fight3d/{sys.argv[1]}/'
for f in sorted(glob.glob(d + 'raw-*.glb')):
    m = load(f, turn=False); b = f[:-4]; np.savez_compressed(b + '.npz', P=m['P'].astype('f4'), N=np.round(m['N'] * 127).astype('i1'), UV=m['UV'].astype('f4'), F=m['F'].astype('u4')); m['color'].resize((2048, 2048), 1).save(b + '.webp', quality=92, method=6)
    q = np.load(b + '.npz'); assert len(q['F']) == len(m['F']) and np.allclose(q['P'], m['P'], atol=1e-5); Image.open(b + '.webp').load(); os.remove(f)
for f in sorted(glob.glob(d + '*.png')): Image.open(f).convert('RGB').save(f[:-4] + '.webp', quality=92, method=6); Image.open(f[:-4] + '.webp').load(); os.remove(f)
print(d, sum(os.path.getsize(f) for f in glob.glob(d + '*')) // 1024, 'KB')
