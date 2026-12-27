// What stands on the board besides the fighters: burning gates and cages. Both sit on a tile somebody can stand on, so they are open in the middle.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const v = (...a) => new T.Vector3(...a), P = Math.PI, cyl = (a, b, h, x, y, z, n = 6) => new T.CylinderGeometry(a, b, h, n).translate(x, y + h / 2, z).toNonIndexed(), HALF = 0.72;
const iron = () => new T.MeshStandardMaterial({ color: '#15131c', metalness: 0.85, roughness: 0.42 }), ember = () => new T.MeshStandardMaterial({ color: '#1a0805', emissive: '#ff3a0c', emissiveIntensity: 1.6 });
export class Props {
  constructor(V) { this.V = V; this.g = []; this.c = []; }
  gate(x, y) {
    const o = new T.Group(), [px, pz] = this.V.pos(x, y), G = [], E = []; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { G.push(cyl(0.05, 0.085, 1.0, a * HALF, 0, b * HALF), cyl(0.0, 0.05, 0.28, a * HALF, 1.0, b * HALF), cyl(0.11, 0.13, 0.10, a * HALF, 0, b * HALF, 8)); E.push(new T.TorusGeometry(0.085, 0.02, 5, 14).rotateX(P / 2).translate(a * HALF, 0.80, b * HALF).toNonIndexed()); }
    E.push(new T.RingGeometry(0.60, 0.66, 40).rotateX(-P / 2).translate(0, 0.03, 0).toNonIndexed(), new T.RingGeometry(0.40, 0.42, 40).rotateX(-P / 2).translate(0, 0.03, 0).toNonIndexed()); const a = new T.Mesh(mergeGeometries(G), iron()), b = new T.Mesh(mergeGeometries(E), ember()); a.castShadow = true; o.add(a, b); o.position.set(px, 0, pz); this.V.S.add(o); this.g.push({ o, b, x: px, z: pz, open: true, k: 1 });
  }
  cage(x, y) {
    const o = new T.Group(), [px, pz] = this.V.pos(x, y), G = [], n = 12, r = 0.62; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * P; G.push(cyl(0.022, 0.022, 1.55, Math.cos(a) * r, 0, Math.sin(a) * r)); } for (const h of [0.05, 0.8, 1.55]) G.push(new T.TorusGeometry(r, 0.03, 5, 30).rotateX(P / 2).translate(0, h, 0).toNonIndexed()); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * P; G.push(new T.CylinderGeometry(0.02, 0.02, 0.8, 5).rotateZ(P / 2 - 0.9).translate(r * 0.5, 1.86, 0).rotateY(-a).toNonIndexed()); }
    const a = new T.Mesh(mergeGeometries(G), new T.MeshStandardMaterial({ color: '#c79a4a', metalness: 0.95, roughness: 0.32, emissive: '#5a3a0c', emissiveIntensity: 0.5 })), body = new T.Mesh(mergeGeometries([new T.CapsuleGeometry(0.17, 0.5, 4, 10).translate(0, 0.62, 0).toNonIndexed(), new T.SphereGeometry(0.13, 12, 9).translate(0, 1.14, 0).toNonIndexed()]), new T.MeshStandardMaterial({ color: '#d8e6ff', emissive: '#7fb0ff', emissiveIntensity: 0.9, roughness: 0.5, transparent: true, opacity: 0.85 }));
    a.castShadow = true; o.add(a, body); o.position.set(px, 0, pz); this.V.S.add(o); this.c.push({ o, a, body, x: px, z: pz, state: 'held', k: 1, t: 0 });
  }
  shut(i) { const g = this.g[i]; g.open = false; this.V.fx.ring(v(g.x, 0.06, g.z), [0.5, 0.8, 1], 2.6, 0.6); this.V.smoke(v(g.x, 0.5, g.z), 14, 1); this.V.wave(g.x, g.z, [0.4, 0.7, 1], 1.6, 9); }
  free(i) { const c = this.c[i]; c.state = 'free'; this.V.fx.ring(v(c.x, 0.06, c.z), [0.6, 0.85, 1], 2.8, 0.7); this.V.fx.pillar(c.x, c.z, [0.5, 0.75, 1], 0.8, 9, 1.3); for (let k = 0; k < 40; k++) this.V.sh.emit({ p: v(c.x + (Math.random() - 0.5) * 1.2, Math.random() * 1.6, c.z + (Math.random() - 0.5) * 1.2), v: v((Math.random() - 0.5) * 4, 1 + Math.random() * 3, (Math.random() - 0.5) * 4), l: 1 + Math.random(), s: 0.05 + Math.random() * 0.1, c: [1, 0.7, 0.2], e: 1.4 }); }
  lose(i) { const c = this.c[i]; c.state = 'lost'; this.V.smoke(v(c.x, 0.7, c.z), 18, 1.2); }
  set(gates, cages) { gates.forEach((g, i) => { const o = this.g[i]; o.open = g.open; if (!g.open) o.k = 0; }); cages.forEach((c, i) => { const o = this.c[i]; o.state = c.state; if (c.state !== 'held') o.k = 0; }); }
  // flames on the posts of an open gate, and everything easing to where it should be. Returns how many flames there are now
  frame(dt, t, nf) {
    const F = this.V.W.flames; for (const g of this.g) { g.k += ((g.open ? 1 : 0) - g.k) * (1 - Math.exp(-dt * 3)); g.b.material.emissiveIntensity = 0.02 + 1.7 * g.k * (0.8 + 0.2 * Math.sin(t * 5 + g.x)); if (g.k > 0.05) { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) F.put(nf++, g.x + a * HALF, 1.18, g.z + b * HALF, 0.085 * g.k, [1.0, 0.28, 0.05], (g.x + a * 0.31 + b * 0.17) % 1); if (Math.random() < dt * 9 * g.k) this.V.emit({ p: v(g.x + (Math.random() - 0.5) * 1.1, 0.05, g.z + (Math.random() - 0.5) * 1.1), v: v(0, 0.8 + Math.random() * 1.6, 0), g: 0.2, l: 0.8 + Math.random() * 0.8, c: [5, 1.0, 0.15], s: 0.025, free: 1 }); } }
    for (const c of this.c) { c.k += ((c.state === 'held' ? 1 : 0) - c.k) * (1 - Math.exp(-dt * (c.state === 'free' ? 5 : 1.6))); c.a.scale.y = Math.max(0.01, c.k); c.a.visible = c.k > 0.03; c.body.position.y = c.state === 'free' ? (1 - c.k) * 1.5 : 0.02 * Math.sin(t * 1.4); c.body.material.opacity = 0.85 * c.k; c.body.visible = c.k > 0.03; }
    return nf;
  }
}
