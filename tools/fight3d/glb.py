"""Reads one of the generated files into arrays, turned so she faces +Z with her left at +X (the generator faces +X)."""
import io, json, struct
import numpy as np
from PIL import Image


def load(path, turn=True):
    import os
    if not os.path.exists(path):                                                     # the small copy made by archive.py
        q = np.load(path[:-4] + '.npz'); P, N = q['P'].astype(float), q['N'] / 127.
        if turn: P, N = [np.stack([-a[:, 2], a[:, 1], a[:, 0]], 1) for a in (P, N)]
        return dict(P=P, N=N, UV=q['UV'].astype(float), F=q['F'].astype(int), color=Image.open(path[:-4] + '.webp').convert('RGB'))
    f = open(path, 'rb').read(); n = struct.unpack('<I', f[12:16])[0]; j = json.loads(f[20:20 + n]); b = f[28 + n:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5120: 'i1', 5121: 'u1', 5123: 'u2', 5125: 'u4', 5126: 'f4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        return np.frombuffer(b, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
    p = j['meshes'][0]['primitives'][0]; A = p['attributes']; m = j['materials'][0]; pbr = m['pbrMetallicRoughness']
    def img(t): v = j['bufferViews'][j['images'][j['textures'][t['index']]['source']]['bufferView']]; o = v.get('byteOffset', 0); return Image.open(io.BytesIO(b[o:o + v['byteLength']])).convert('RGB')
    P, N = acc(A['POSITION']).astype(float), acc(A['NORMAL']).astype(float)
    if turn: P, N = [np.stack([-q[:, 2], q[:, 1], q[:, 0]], 1) for q in (P, N)]
    return dict(P=P, N=N, UV=acc(A['TEXCOORD_0']).astype(float), F=acc(p['indices']).reshape(-1, 3).astype(int), color=img(pbr['baseColorTexture']), orm=img(pbr['metallicRoughnessTexture']), normal=img(m['normalTexture']))


def tint(m):
    """Colour of the texture at each vertex, 0 to 1."""
    a = np.asarray(m['color'].resize((1024, 1024))) / 255; u = (m['UV'] % 1 * 1023).astype(int); return a[u[:, 1], u[:, 0]]


def weld(P, tol=1e-5):
    """One number per place in space (the files split vertices along texture seams)."""
    _, i = np.unique(np.round(P / tol).astype(np.int64), axis=0, return_inverse=True); return i.ravel()


def islands(F, W):
    """Which connected piece every triangle belongs to."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    T = W[F]; n = W.max() + 1; e = np.vstack([T[:, :2], T[:, 1:]]); _, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)), directed=False); return l[T[:, 0]]


def keep(m, mask):
    """The same mesh with only the chosen triangles."""
    F = m['F'][mask]; u, i = np.unique(F, return_inverse=True); return {**m, 'P': m['P'][u], 'N': m['N'][u], 'UV': m['UV'][u], 'F': i.reshape(-1, 3), **({'C': m['C'][u]} if 'C' in m else {})}
