// Our own moves for the spear, the pistols and the covering stance, in the kit's pose format (metres and radians, facing +Z, its left is +X).
// h hips, hr hips turn, c chest bend, hd head, sp/sd weapon grip and direction (fixed to the ground), lp left hand, la left grip axis.
import { bake, curves } from './rig.js';
import { CUTS } from './moves.js';
const V = (...a) => a, K = (t, h, hr, c, hd, sp, sd, lp, se = V(1, 0, 0)) => ({ t, h, hr, c, hd, sp, sd, se, lp, lg: 0, w: 0 });
const clip = (o) => { o.cv = curves(o); o.lift ??= []; o.hits ??= []; o.trails ??= []; o.im ??= 99; o.adv = 0; return o; };
// ---- Bulwark: spear low at the hip, shield leading ----
export const SL = [0.17, 0.27, 0.15], SR = [-0.20, -0.30, -0.75];
const sG = [V(0, 0.90, -0.02), V(0.02, -0.42, 0), V(0.05, -0.18, 0), V(0, 0.52), V(-0.30, 1.10, 0.12), V(0.10, 0.06, 1), V(0.30, 1.20, 0.50)];
export const S_GUARD = K(0, ...sG);
const jab = (t, up, dn = 0) => [K(t + 0.10, V(-0.02, 0.875, -0.12), V(0.02, -0.62, 0), V(0.02, -0.34, 0), V(0, 0.82), V(-0.36, 1.16 + up, -0.18), V(0.13, 0.03 - up * 0.3, 1), V(0.33, 1.18, 0.36)), K(t + 0.21, V(0.02, 0.86, 0.17), V(0.10, 0.06, 0), V(0.14, 0.32, 0), V(-0.05, -0.30), V(-0.10, 1.28 + up - dn * 0.25, 0.74), V(0.03, -0.04 - up * 0.4 - dn, 1), V(0.38, 1.12, 0.12)), K(t + 0.29, V(0.02, 0.86, 0.17), V(0.10, 0.04, 0), V(0.14, 0.28, 0), V(-0.05, -0.28), V(-0.11, 1.27 + up - dn * 0.25, 0.70), V(0.03, -0.04 - up * 0.4 - dn, 1), V(0.38, 1.12, 0.14))];
const thrust = (dn) => clip({ len: 1.75, keys: [K(0, ...sG), ...jab(0.10, 0, dn), ...jab(0.44, 0.10, dn), ...jab(0.80, -0.10, dn), K(1.75, ...sG)], L: { s: SL, m: [[0.16, 0.30, [0.17, 0.40, 0.15], 0.06], [1.30, 1.60, SL, 0.06]] }, R: { s: SR, m: [] }, lift: [[0.2, 1.5, 0.5, 'R']], hits: [[0.31, 'hit'], [0.65, 'hit'], [1.01, 'hit']] });
export const THRUST = thrust(0), THRUST_LOW = thrust(0.5); // the low one is for small enemies
export const RAM = clip({ len: 1.45, keys: [K(0, ...sG), K(0.32, V(-0.03, 0.80, -0.20), V(0.05, -0.55, 0), V(0.22, -0.30, -0.05), V(-0.10, 0.76), V(-0.36, 1.00, -0.05), V(0.2, 0.25, 1), V(0.26, 1.02, 0.24)), K(0.47, V(0.02, 0.86, 0.34), V(0.12, 0.25, 0), V(0.20, 0.42, 0.05), V(-0.1, -0.60), V(-0.40, 1.05, -0.10), V(0.25, 0.4, 1), V(0.10, 1.26, 0.86)), K(0.72, V(0.02, 0.85, 0.36), V(0.12, 0.22, 0), V(0.20, 0.38, 0.05), V(-0.1, -0.55), V(-0.40, 1.05, -0.08), V(0.25, 0.4, 1), V(0.11, 1.26, 0.82)), K(1.45, ...sG)], L: { s: SL, m: [[0.30, 0.47, [0.17, 0.74, 0.15], 0.12], [0.90, 1.25, SL, 0.08]] }, R: { s: SR, m: [] }, lift: [[0.35, 1.2, 0.6, 'R']], hits: [[0.47, 'slam']], im: 0.47 });
// ---- Lamplighter: loose stance, one pistol high, one low ----
export const GLF = [0.13, 0.20, 0.25], GRF = [-0.15, -0.20, -0.55]; const UP = V(0, 1, -0.10);
const gG = [V(0, 0.955, 0), V(0, -0.20, 0), V(-0.02, -0.10, 0.02), V(0, 0.28), V(-0.22, 1.16, 0.34), V(0, 0.92, 0.38), V(0.27, 1.02, 0.28)];
export const G_GUARD = K(0, ...gG);
const aimR = (t, k = 0) => K(t, V(0.01, 0.935, -0.03 - k * 0.03), V(0, -0.30 - k * 0.04, 0), V(-0.05 - k * 0.12, -0.16 - k * 0.05, 0), V(0.02, 0.44), V(-0.16, 1.47 + k * 0.10, 0.66 - k * 0.09), V(0, 1, -0.02 - k * 0.6), V(0.20, 1.18, 0.40)), aimL = (t, k = 0) => K(t, V(0.01, 0.935, 0.01 - k * 0.03), V(0, 0.16, 0), V(-0.02 - k * 0.12, 0.20 + k * 0.05, 0), V(0.02, -0.34), V(-0.24, 1.22, 0.42), V(0, 1, 0.1), V(0.13, 1.47 + k * 0.10, 0.70 - k * 0.09)), both = (t, k = 0) => K(t, V(0, 0.92, 0.02 - k * 0.05), V(0, 0, 0), V(-0.02 - k * 0.16, 0, 0), V(0.02, 0), V(-0.14, 1.47 + k * 0.10, 0.70 - k * 0.10), V(0, 1, -0.02 - k * 0.6), V(0.14, 1.47 + k * 0.10, 0.70 - k * 0.10));
export const VOLLEY = clip({ len: 1.75, up: UP, keys: [K(0, ...gG), aimR(0.24), aimR(0.30), aimR(0.345, 1), aimL(0.56), aimL(0.60), aimL(0.645, 1), both(0.90), both(0.96), both(1.005, 1.3), both(1.20), K(1.75, ...gG)], L: { s: GLF, m: [] }, R: { s: GRF, m: [] }, hits: [[0.305, 'shotR'], [0.605, 'shotL'], [0.965, 'shotB']] });
export const SNAP = clip({ len: 1.35, up: UP, keys: [K(0, ...gG), both(0.16), both(0.22), both(0.265, 1), both(0.42), both(0.46), both(0.505, 1.3), both(0.70), K(1.35, ...gG)], L: { s: GLF, m: [] }, R: { s: GRF, m: [] }, hits: [[0.225, 'shotB'], [0.465, 'shotB']] });
export const COVER = K(0, V(0, 0.90, -0.02), V(0, -0.22, 0), V(0.02, -0.12, 0), V(0, 0.36), V(-0.15, 1.45, 0.62), V(0, 1, 0), V(0.12, 1.38, 0.52));
// ---- how each of them stands to be looked at (the title and the victory) ----
export const SHOW = {
  breaker: { k: K(0, V(0.060, 0.950, -0.02), V(0.02, 0.34, 0.13), V(0.02, -0.20, -0.24), V(0.16, -0.24), V(-0.03, 1.25, 0.40), V(0.03, -1, 0.12), V(0, 1.2, 0.3), V(1, 0, 0)), L: [0.11, -0.02, 0.35], R: [-0.17, 0.30, -0.45] },
  bulwark: { k: K(0, V(-0.03, 0.890, -0.04), V(0.04, -0.34, -0.10), V(0.05, 0.12, 0.17), V(0.12, 0.22), V(-0.50, 1.16, 0.06), V(-0.22, 1, 0.04), V(0.30, 1.10, 0.42)), L: [0.25, 0.30, 0.20], R: [-0.26, -0.20, -0.85] },
  lamp: { k: K(0, V(-0.070, 0.958, 0), V(-0.04, -0.52, -0.15), V(-0.14, 0.34, 0.27), V(0.12, 0.30), V(-0.36, 1.50, 0.20), V(0.30, 0.16, -1), V(0.36, 0.98, 0.10)), L: [0.10, 0.27, 0.10], R: [-0.08, -0.06, -0.60] },
};
// ---- the kit's great-sword cuts, one at a time ----
const part = (a, b, o) => ({ ...CUTS, from: a, to: b, ...o });
export const CLEAVE = part(0.30, 2.02, { rate: 1.45, back: 0, hits: [[1.418, 'step'], [1.490, 'hit']] }), DROP = part(4.36, 6.10, { rate: 1.35, back: 1.36, hits: [[5.399, 'step'], [5.470, 'slam']] });
