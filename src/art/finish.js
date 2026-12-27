// The Rogue's Finish on the art page: the same two pieces the fight uses (src/fight3d/cutin.js and finale.js), run by a clock of their own.
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '../fight3d/finale.css';
import { FINALE as N } from '../fight3d/data.js';
import { CutIn } from '../fight3d/cutin.js';
import { Finale } from '../fight3d/finale.js';
import { ROGUES } from './data.js';

const $ = (id) => document.getElementById(id), BASE = import.meta.env.BASE_URL, small = matchMedia('(pointer: coarse)').matches, FOES = { one: ['toller'], many: ['wick', 'toller', 'wick', 'toller', 'wick'], won: ['wick', 'toller', 'warlord'] };
const cut = new CutIn($('f3-cut'), BASE), fin = new Finale($('f3-fin'), BASE, small), face = (id) => `${BASE}portraits/${id}.webp`, wait = () => new Promise((ok) => requestAnimationFrame(ok));
let who = 0, skip = false, busy = false; const kept = {};
const sound = (n, v = 0.8, rate = 1) => { const a = (kept[n] ??= new Audio(`${BASE}fight3d/sound/${n}-1.mp3`)); a.currentTime = 0; a.volume = v; a.playbackRate = rate; a.play().catch(() => {}); };
const faces = () => { $('faces').innerHTML = ROGUES.map(([id], i) => `<button data-who="${i}" class="${i === who ? 'on' : ''}" aria-label="Rogue ${i + 1}" aria-pressed="${i === who}"><img src="${BASE}fight3d/eyes/${id}.webp" alt=""></button>`).join(''); }; faces();

// runs one part until its time is up or a tap ends it
async function run(long, step, at = []) { let t = 0, was = performance.now(); skip = false; while (t < long && !skip) { await wait(); const now = performance.now(), dt = Math.min(0.05, (now - was) / 1000); was = now; t += dt; step(t, dt); while (at.length && t >= at[0][0]) at.shift()[1](); } return !skip; }
async function play(kind) {
  if (busy) return; busy = true; const [id, sex] = ROGUES[who], hero = `rogue-${sex}`, poster = `poster-${sex}`; cut.load(face(id)); await fin.load(['ground', hero, ...(kind === 'won' ? [poster] : []), ...new Set(FOES[kind])]); const ink = (_, dt) => { fin.step(dt); fin.draw(); };
  sound('whoosh', 0.9, 0.8); sound('knife', 0.7, 0.8); cut.start(face(id)); let on = await run(N.cut, (t) => cut.step(t)); cut.end();
  if (on && fin.start(hero, FOES[kind], { full: true })) { on = await run(fin.long, ink, [[N.line, () => { sound('knife', 1, 0.85); sound('cleave', 0.8, 1.1); }], [N.line + N.hold, () => { sound('break', 0.9, 0.85); sound('fall', 0.6); }]]); if (on && kind === 'won' && fin.poster(hero, 'Your Rogue')) { sound('bell', 0.8, 0.8); await run(fin.long, ink); } }
  fin.end(); busy = false;
}
addEventListener('pointerdown', (e) => { if (busy && e.target.closest('#f3-fin, #f3-cut')) skip = true; });
addEventListener('click', (e) => { const f = e.target.closest('[data-who]'), p = e.target.closest('[data-play]'); if (f) { who = +f.dataset.who; faces(); } if (p) play(p.dataset.play); });
export const parts = { cut, fin }; if (new URLSearchParams(location.search).has('test')) window.__finish = { parts, get busy() { return busy; } };
