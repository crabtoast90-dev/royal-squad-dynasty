// Which numbers balance-depth.json was measured with: the report says so when they have changed since.
import { ERA8 } from '../src/dynasty/era8.js';
export function fingerprint() {
  const t = JSON.stringify([ERA8.real, ERA8.combat, ERA8.pairing]); let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}
