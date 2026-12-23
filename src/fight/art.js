// Sprite sheets and the frame that is showing. Attack timing bends so the hit frame lands on the sim's hit.
import { COMBAT } from '../combat/data.js';
import { MOVES } from './moves.js';
const SHEETS = { warrior: 'knight-drawn', rogue: 'rogue', mage: 'mage', hunter: 'hunter', priest: 'priest', paladin: 'paladin' };
const READY = __SPRITES__;                                  // the sheets that exist, listed at build time
const loadImage = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('picture failed to load: ' + src)); im.src = src; });

export const art = { sheets: {}, fx: {}, portraits: {}, field: null, drawn: Object.keys(COMBAT.classes).filter((c) => READY.includes(`${SHEETS[c]}-pixel-blue`)) };
export async function loadArt() {
  const jobs = art.drawn.flatMap((c) => ['blue', 'red'].map(async (t, side) => {
    const base = `sprites/${SHEETS[c]}-pixel-${t}`;
    const [m, im] = await Promise.all([fetch(`${base}.json`).then((r) => r.json()), loadImage(`${base}.webp`)]);
    for (const a of Object.values(m.anims)) { a.len = a.ms.reduce((x, y) => x + y, 0); a.hitT = a.hit == null ? 0 : a.ms.slice(0, a.hit).reduce((x, y) => x + y, 0); }
    (art.sheets[c] ??= [])[side] = { ...m, im };
  }));
  jobs.push(Promise.all([loadImage('field/bg-far.webp'), loadImage('field/bg-ground.webp')]).then(([far, ground]) => { art.field = { far, ground }; }));
  jobs.push(fetch('fx/fx.json').then((r) => r.json()).then((m) => Promise.all(Object.entries(m).map(async ([k, v]) => { art.fx[k] = { ...v, im: await loadImage(`fx/${k}.webp`) }; }))));
  await Promise.all(jobs);
  // the portraits come right after, so the page opens sooner; a cut-in that is not here yet shows its words alone
  for (const c of Object.keys(COMBAT.classes)) ['blue', 'red'].forEach((t, i) => loadImage(`cutins/${c}-${t}.webp`).then((im) => { (art.portraits[c] ??= [])[i] = im; }).catch((e) => console.warn(e.message)));
}
// the drawing an ability uses, if this class has it
export const animOf = (sheet, k) => (sheet?.anims[MOVES[k]?.anim] ? MOVES[k].anim : 'attack');
// t: ms since the animation began; hit: when the blow must land; total: when the unit is free again
export function frameAt(sheet, anim, t, hit, total) {
  const a = sheet.anims[anim] ?? sheet.anims.attack;
  t += 0.001; if (hit && a.hitT) t = t < hit ? (t / hit) * a.hitT : a.hitT + ((t - hit) / (total - hit)) * (a.len - a.hitT);
  t = a.loop ? t % a.len : Math.min(t, a.len - 0.1);
  let i = 0; while (i < a.ms.length - 1 && t >= a.ms[i]) t -= a.ms[i++];
  return a.first + i;
}
export function drawFrame(g, s, n, x, y, k, flip) {          // k: canvas pixels per art pixel, a whole number
  g.save(); g.translate(Math.round(x), Math.round(y)); if (flip) g.scale(-1, 1); g.imageSmoothingEnabled = false;
  g.drawImage(s.im, (n % s.cols) * s.w, Math.floor(n / s.cols) * s.h, s.w, s.h, -Math.round(s.anchorX) * k, -Math.round(s.groundY) * k, s.w * k, s.h * k); g.restore();
}
