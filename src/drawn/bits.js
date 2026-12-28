// Scraps of ink and sparks of light: many small shards in one draw call. Sparks are light added on top and stretch along the way they fly.
import * as T from 'three';
const M = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), R = Math.random;
export class Bits {
  constructor(S, n, light) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.75, 0, 0, -0.1, 0.2, 0, 0.8, 0.05, 0, 0.05, -0.16, 0], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); this.n = n; this.light = light; this.L = [];
    this.m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, blending: light ? T.AdditiveBlending : T.NormalBlending }), n); this.m.frustumCulled = false; this.m.renderOrder = light ? 905 : 900; for (let i = 0; i < n; i++) this.m.setColorAt(i, new T.Color(1, 1, 1)); this.m.count = 0; S.add(this.m);
  }
  add(o) { if (this.L.length >= this.n) this.L.splice(0, 8); this.L.push({ g: 7, d: 1.4, a: R() * 6, w: (R() - 0.5) * 16, ...o, t0: o.t }); }
  step(dt, cam) {
    this.L = this.L.filter((b) => (b.wait > 0 ? (b.wait -= dt, true) : (b.t -= dt) > 0)); let i = 0; const e = cam.matrixWorld.elements;
    for (const b of this.L) {
      if (b.wait > 0) continue; b.v.y -= dt * b.g; b.v.multiplyScalar(Math.exp(-dt * b.d)); if (b.to) b.v.addScaledVector(X.subVectors(b.to, b.p), dt * b.pull); b.p.addScaledVector(b.v, dt); if (b.p.y < 0.03) { b.p.y = 0.03; b.v.multiplyScalar(0.2); b.w = 0; } const k = Math.min(1, (b.t / b.t0) * 3), s = b.s * k;
      if (this.light) { Z.subVectors(cam.position, b.p).normalize(); const v = b.v.length(); X.copy(b.v).multiplyScalar(1 / (v || 1)); Y.crossVectors(Z, X); const y = Y.length(); if (y < 0.05 || v < 0.05) { X.set(e[0], e[1], e[2]); Y.set(e[4], e[5], e[6]); } else Y.multiplyScalar(1 / y); X.multiplyScalar(s * (1 + v * 0.55)); Y.multiplyScalar(s * 1.1); }
      else { b.a += b.w * dt; const c = Math.cos(b.a), q = Math.sin(b.a), f = 0.35 + 0.65 * Math.abs(Math.cos(b.a * 1.7)); X.set(e[0] * c + e[4] * q, e[1] * c + e[5] * q, e[2] * c + e[6] * q).multiplyScalar(s); Y.set(e[4] * c - e[0] * q, e[5] * c - e[1] * q, e[6] * c - e[2] * q).multiplyScalar(s * f); }
      M.makeBasis(X, Y, Z).setPosition(b.p); this.m.setMatrixAt(i, M); this.m.setColorAt(i, b.c); i++;
    }
    this.m.count = i; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true;
  }
}
