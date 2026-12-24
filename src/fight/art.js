// Sprite sheets and the frame that is showing. Attack timing bends so the hit frame lands on the sim's hit.
import { COMBAT } from '../combat/data.js';
import { MOVES } from './moves.js';
const SHEETS = { warrior: 'knight-drawn', rogue: 'rogue', mage: 'mage', hunter: 'hunter', priest: 'priest', paladin: 'paladin' };
const READY = __SPRITES__;                                  // the sheets that exist, listed at build time
const loadImage = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('picture failed to load: ' + src)); im.src = src; });

// A boss: their class's own red drawing, its reds turned to violet and darkened, drawn larger on the field.
export const bossOf = (cls) => `boss-${cls}`;
function dusk(im) {
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const [r, G, b] = [a[i], a[i + 1], a[i + 2]]; if (r > 60 && r > G * 1.5 && r > b * 1.4) { a[i] = r * 0.52; a[i + 1] = G * 0.45; a[i + 2] = Math.min(255, r * 0.82); } else { a[i] = r * 0.72; a[i + 1] = G * 0.68; a[i + 2] = b * 0.82; } }
  g.putImageData(d, 0, 0); return c;
}
export const PLACES = { 'Ember Court': 'ember', 'Night Knives': 'night', 'The Hunt': 'hunt', 'The Warlord': 'boss', 'The Archmage': 'boss', 'The Huntmaster': 'boss', 'The Tyrant': 'boss', 'Glass cannons': 'ember', 'Casters and healers': 'ember', Swarm: 'night', Duelists: 'night', 'Dodgers and fliers': 'hunt' };
export const art = { sheets: {}, fx: {}, portraits: {}, field: null, drawn: Object.keys(COMBAT.classes).filter((c) => READY.includes(`${SHEETS[c]}-pixel-blue`)) };
// Where a fight happens, by the enemy squad's name. The meadow is the home field, and stands in until another painting has loaded.
const places = {};
let wanted = '';
export function place(name) {
  const k = PLACES[name] ?? 'bg-ground'; wanted = k; if (places[k]) art.field = places[k];
  return (places[k] ? Promise.resolve() : loadImage(`field/${k}.webp`).then((im) => { places[k] = im; if (wanted === k || !art.field) art.field = im; }));
}
export async function loadArt() {
  const jobs = art.drawn.flatMap((c) => ['blue', 'red'].map(async (t, side) => {
    const base = `sprites/${SHEETS[c]}-pixel-${t}`;
    const [m, im] = await Promise.all([fetch(`${base}.json`).then((r) => r.json()), loadImage(`${base}.webp`)]);
    for (const a of Object.values(m.anims)) { a.len = a.ms.reduce((x, y) => x + y, 0); a.hitT = a.hit == null ? 0 : a.ms.slice(0, a.hit).reduce((x, y) => x + y, 0); }
    (art.sheets[c] ??= [])[side] = { ...m, im };
  }));
  jobs.push(place(''));
  jobs.push(fetch('fx/fx.json').then((r) => r.json()).then((m) => Promise.all(Object.entries(m).map(async ([k, v]) => { art.fx[k] = { ...v, im: await loadImage(`fx/${k}.webp`) }; }))));
  await Promise.all(jobs);
  for (const c of ['warrior', 'mage', 'hunter', 'paladin']) if (art.sheets[c]) art.sheets[bossOf(c)] = art.sheets[c].map((m) => ({ ...m, im: dusk(m.im) })); // one boss an era
  // the portraits come right after, so the page opens sooner; a cut-in that is not here yet shows its words alone
  loadImage('cutins/boss.webp').then((im) => { art.portraits.boss = im; }).catch((e) => console.warn(e.message));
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

// a unit's picture for the setup screen: its idle frame
export function face(cls, side, size = 92) {
  const m = art.sheets[cls]?.[side]; if (!m) return '';
  const key = `${cls}${side}${size}`; if (faces[key]) return faces[key];
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  if (side) { g.translate(size, 0); g.scale(-1, 1); }
  g.drawImage(m.im, 0, 0, m.w, m.h, Math.round(size / 2 - m.anchorX), Math.round(size - 4 - m.groundY), m.w, m.h);
  return (faces[key] = c.toDataURL());
}
const faces = {};
