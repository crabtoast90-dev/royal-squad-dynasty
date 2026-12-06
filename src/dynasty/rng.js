// Seeded random numbers. The state is a plain number kept inside the game state (s.rng), so
// the whole game can be cloned (structuredClone) and replayed exactly in Node and the browser.
export function rand(s) {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const randInt = (s, n) => Math.floor(rand(s) * n); // 0..n-1
export const pick = (s, list) => list[randInt(s, list.length)];
export function shuffle(s, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(s, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function weighted(s, weights) {
  const total = weights.reduce((a, w) => a + w, 0);
  let r = rand(s) * total;
  for (let i = 0; i < weights.length; i++) if ((r -= weights[i]) < 0) return i;
  return weights.length - 1;
}
