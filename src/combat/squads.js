// Making squads: random ones and small changes to one. Shared by the report and the "surprise me" button.
import { CLASS_IDS, SLOTS } from './data.js';
import { classAbilities } from './sim.js';

const pick = (r, list) => list[Math.floor(r() * list.length)];
export const shuffle = (r, list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// every order a class may use (slot 3 abilities stay in slot 3)
const memo = new WeakMap();
export function orders(data, cls) {
  let m = memo.get(data); if (!m) memo.set(data, (m = {}));
  if (m[cls]) return m[cls];
  const [a, b, c] = classAbilities(data, cls, 'regular');
  return (m[cls] = [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]].filter((o) => o.every((k, i) => !data.abilities[k].slot || data.abilities[k].slot === i + 1)));
}
export const defaultOrder = (data, cls) => orders(data, cls)[0];

export function randomSquad(data, r, size, classes = null) {
  const spots = shuffle(r, SLOTS).slice(0, size);
  return spots.map((at, i) => { const cls = classes ? classes[i] : pick(r, CLASS_IDS); return { cls, at, order: pick(r, orders(data, cls)) }; });
}
// one small change; what: any of 'cls', 'at', 'order'
export function mutate(data, r, squad, what) {
  const s = squad.map((u) => ({ ...u })), w = pick(r, what), u = pick(r, s);
  if (w === 'cls') { u.cls = pick(r, CLASS_IDS); u.order = pick(r, orders(data, u.cls)); }
  else if (w === 'order') u.order = pick(r, orders(data, u.cls));
  else { const at = pick(r, SLOTS), other = s.find((v) => v.at === at); if (other) other.at = u.at; u.at = at; }
  return s;
}
export const makeup = (squad) => squad.map((u) => u.cls).sort((a, b) => CLASS_IDS.indexOf(a) - CLASS_IDS.indexOf(b)).join('+');
