// Who looks like what. base: the figure it is built on; H: their own light, main colour and second colour; glass: the two colours their glass is made of;
// gown: cloth of their class (the cape is their family's). tall: metres, for clicks and health bars. Where a class still wears one of Lightfast's own
// figures it is a stand-in, recoloured.
import * as T from 'three';
import { CLEAVE, DROP, THRUST, THRUST_LOW, RAM, VOLLEY } from './figure/clips.js';
export const BODY = {
  warrior: { base: 'breaker', tall: 2.15, H: [[1.0, 0.30, 0.10], [1.0, 0.10, 0.03]], glass: ['#ff5a2a', '#ffb060'], gown: ['#5a0a08', '#ff5a1c', { hem: 0.80, sx: 1.5, sy: 0.52 }] },
  paladin: { base: 'breaker', tall: 2.15, H: [[1.0, 0.78, 0.30], [1.0, 0.45, 0.08]], glass: ['#ffd070', '#fff4d0'], gown: ['#8a5a10', '#ffe08a', { hem: 0.80, sx: 1.5, sy: 0.52 }] },
  rogue: { base: 'bulwark', tall: 2.1, H: [[1.0, 0.16, 0.42], [0.55, 0.02, 0.30]], glass: ['#ff2a6a', '#7a1040'], gown: ['#2a0414', '#d01a50', { hem: 0.62, sx: 1.7, sy: 0.42 }] },
  hunter: { base: 'lamp', tall: 2.0, H: [[0.22, 1.0, 0.36], [0.04, 0.45, 0.20]], glass: ['#3ae070', '#c0ff70'], gown: ['#04401c', '#50e070', { hem: 0.55, sx: 0.8, sy: 0.7 }] },
  mage: { base: 'lamp', tall: 2.0, H: [[0.42, 0.42, 1.0], [0.70, 0.16, 1.0]], glass: ['#5a60ff', '#c060ff'], gown: ['#1a10a0', '#9a50ff', { hem: 0.55, sx: 0.8, sy: 0.7 }] },
  priest: { base: 'lamp', tall: 2.0, H: [[0.62, 0.92, 1.0], [0.20, 0.55, 1.0]], glass: ['#b0ecff', '#f4fbff'], gown: ['#1a5a80', '#c8f4ff', { hem: 0.55, sx: 0.8, sy: 0.7 }] },
  wick: { base: 'skim', tall: 1.2, H: [[1.0, 0.30, 0.05], [0.8, 0.04, 0.02]] },
  toller: { base: 'diver', tall: 2.75, H: [[1.0, 0.18, 0.03], [0.8, 0.03, 0.02]] },
  warlord: { base: 'diver', tall: 4.0, size: 1.5, H: [[1.0, 0.10, 0.10], [0.9, 0.02, 0.10]] },
};
const one = (gun, at) => ({ ...VOLLEY, hits: [[at, gun]], len: 1.15 }), jab = (C) => ({ ...C, hits: [C.hits[0]], len: 0.62 });
// Which movement plays for which skill, by figure
export const CLIPS = {
  breaker: { any: CLEAVE, sword: CLEAVE, maul: DROP, cleave: CLEAVE, hammer: DROP, fast: CLEAVE },
  bulwark: { any: jab(THRUST), anyLow: jab(THRUST_LOW), knivesLow: jab(THRUST_LOW), shadowstep: { ...THRUST, hits: [THRUST.hits[0]], len: 0.75 }, shadowstepLow: { ...THRUST_LOW, hits: [THRUST_LOW.hits[0]], len: 0.75 }, finish: RAM },
  lamp: { any: one('shotR', 0.305), volley: { ...VOLLEY, hits: [[0.305, 'shotR'], [0.605, 'shotL'], [0.965, 'shotB']] }, light: one('shotR', 0.305) },
  skim: { any: CLEAVE }, diver: { any: CLEAVE, wind: DROP },
};
// a stand-in: the same figure with its glass in the class's own colours
export function standIn(kits, who, K) {
  if (kits['_' + who]) return kits['_' + who]; const B = BODY[who], geo = K.geo.clone(), M = geo.attributes.aM, c = geo.attributes.color, d = geo.attributes.aC, A = new T.Color(B.glass[0]), Z = new T.Color(B.glass[1]);
  for (const [a, C] of [[c, A], [d, Z]]) for (let i = 0; i < a.count; i++) { const k = M.getW(i); if (k !== 1 && k !== 3 && k !== 4) continue; const l = Math.max(a.getX(i), a.getY(i), a.getZ(i)); a.setXYZ(i, C.r * l, C.g * l, C.b * l); }
  const own = Object.create(Object.getPrototypeOf(K)); return (kits['_' + who] = Object.assign(own, K, { geo }));
}
