// One era with grid fights (grid-era.html). The year is the live game's own (src/view/dynasty.js over src/dynasty/sim.js) with this era's data;
// the fight is the grid fight. A model of src/main.js with one mode.
//   ?test: the clock moves only by __era.advance(ms). ?seed=N. ?year=N: the scripted player plays up to that year. ?tune=path:value. ?savetest.
import { createFeedback } from '../../feedback.js';
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/eb-garamond/latin-400.css';
import '@fontsource/eb-garamond/latin-400-italic.css';
import '@fontsource/eb-garamond/latin-600.css';
import '@fontsource/eb-garamond/latin-700.css';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import { createClock, STEP } from '../../clock.js';
import { applyTune } from '../../tune.js';
import { eraDigest, newEra, choose } from '../../dynasty/sim.js';
import { sensibleBot } from '../../dynasty/bots.js';
import { createStore } from '../../save.js';
import { createDynasty } from '../../view/dynasty.js';
import { drawSnapshot } from '../../view/snapshot.js';
import { createStage, figure, astro } from '../../vesper/stage.js';
import { loadArt } from '../../fight/art.js';
import { ERA } from './rules.js';
import { createField } from './field.js';
import '../../vesper/theme.css';
import '../../vesper/vesper.css';
import '../../fight/theme.css';
import '../theme.css';
import '../grid.css';
import './year.css';

const params = new URLSearchParams(location.search), TEST = params.has('test'), $ = (id) => document.getElementById(id);
const DATA = { ...applyTune({ ...ERA, grid: undefined }, params.get('tune')), grid: ERA.grid };
let seed = Number(params.get('seed') ?? 0) || (TEST ? 1 : 1 + Math.floor(Math.random() * 99999));
const clock = createClock({ manual: TEST }), reduced = matchMedia('(prefers-reduced-motion: reduce)'), store = createStore('royal-squad-grid-era-2');
const SAVES = params.has('savetest') || (!TEST && !['seed', 'year', 'tune'].some((k) => params.has(k)));
const field = createField({ root: $('fight'), onLeave: () => back(), openCard: (id) => game.sheet.open(id) });
const stage = createStage({ reducedMotion: () => reduced.matches });
let kept = true, screen = 'start', saved = null, asked = 0;
const game = createDynasty({ data: DATA, battle: field, stage, root: $('card-root'), boardRoot: $('nextup'), yearEl: $('year'), now: () => clock.time, reducedMotion: () => reduced.matches,
  onAgain: () => { seed += 1; enter(); }, onSave(s, page) { if (!SAVES || !s) return; if (s.over) { kept = true; store.drop(); } else kept = store.put({ s, ...page }); } });

const NEW_WORDS = 'Eight years, four long fights, the last one a boss. Losing a fight never ends the run. About an hour; it saves as you go.';
function drawStart() {
  saved = SAVES ? store.get() : null;
  try { paintStart(); } catch (e) { console.warn(`the save cannot be read: ${e.message}`); store.shelve(); saved = null; paintStart(); }
}
function paintStart() {
  const s = saved?.s ?? newEra(DATA, seed), F = s.people.filter((p) => p.role === 'fighter'), b = $('new');
  $('start').querySelectorAll('.v-astro, .v-fig').forEach((e) => e.remove()); $('start').insertAdjacentHTML('afterbegin', astro() + figure(DATA.content, F[seed % F.length]));
  $('resume').hidden = !saved; if (saved) $('resume').querySelector('span').textContent = `Year ${s.year} of ${s.years}. ${F.slice(0, 3).map((p) => p.name).join(', ')} and the rest are waiting.`;
  b.classList.toggle('old', !!saved); b.classList.remove('ask'); b.querySelector('b').textContent = saved ? 'Start again' : 'Raise a family'; b.querySelector('span').textContent = NEW_WORDS;
}
function dress() { document.body.classList.add('vesper'); if (screen === 'start') document.body.dataset.tone = 'fire'; }
function begin() { const s = newEra(DATA, seed), to = Number(params.get('year') ?? 1); while (!s.over && s.year < to) choose(DATA, s, sensibleBot(DATA, s)); return s; }
function enter(from = null) {
  screen = 'era'; dress(); field.music('menu'); $('start').hidden = true; $('table').hidden = $('back').hidden = $('nextup').hidden = false; document.body.dataset.screen = 'era'; calm();
  if (from) seed = from.s.seed; if (SAVES) store.claim();
  if (!from) return game.start(begin());
  try { game.start(from.s, from); } catch (e) { console.warn(`the save cannot be played on: ${e.message}`); store.shelve(); leave(); }
}
function leave() {
  game.stop(); field.music('menu'); field.air('menu'); screen = 'start'; dress(); stage.scene(); if (!params.has('seed') && !TEST) seed = 1 + Math.floor(Math.random() * 99999); drawStart();
  delete document.body.dataset.screen; $('start').hidden = false; $('table').hidden = $('back').hidden = $('nextup').hidden = true;
}
let askedAt = 0;
const leaveBtns = () => [$('back'), $('fight').querySelector('.g-leave')], calm = () => { clearTimeout(asked); asked = 0; const [a, b] = leaveBtns(); a.textContent = '‹ Back'; a.classList.remove('ask'); b.textContent = 'Leave'; };
function back() { // leaving an era that is not being saved loses it, so that asks once more
  if (game.begun && !(SAVES && kept) && !asked) { for (const b of leaveBtns()) b.textContent = 'Lose this family?'; askedAt = performance.now(); asked = setTimeout(calm, 4000); return; }
  if (asked && performance.now() - askedAt < 500) return; calm(); leave();
}
$('back').addEventListener('click', back);
$('resume').addEventListener('click', () => { drawStart(); if (saved) enter(saved); });
$('new').addEventListener('click', (e) => {
  const b = e.currentTarget; if (!b.classList.contains('ask')) drawStart();
  if (saved && !b.classList.contains('ask')) { b.classList.add('ask'); b.querySelector('b').textContent = `Lose year ${saved.s.year}?`; b.querySelector('span').textContent = 'A new family takes the place of the saved one. Tap again to start.'; askedAt = performance.now(); return; }
  if (b.classList.contains('ask') && performance.now() - askedAt < 500) return; enter();
});
addEventListener('storage', () => { if (!SAVES) return; if (screen === 'start') drawStart(); else if (!store.mine()) { leave(); if (saved) $('resume').querySelector('span').textContent = 'Opened in another tab. Tap to play it here instead.'; } });
addEventListener('beforeunload', (e) => { if (!TEST && screen === 'era' && game.begun && !(SAVES && kept)) e.preventDefault(); });

let paused = false;
function step(dt) { if (paused) return; clock.tick(dt); if (screen !== 'start') { game.tick(); field.update(dt); } }
const lines = () => { const s = game.era; if (screen === 'start' || !s) return [document.title, 'the start screen']; const i = game.info(); return [`${document.title}: year ${s.year} of ${s.years}`, i.card ? i.card.title : i.view === 'fight' || i.view === 'lineup' ? `${s.foes?.name}, turn ${field.state().turn ?? 0}` : i.view, i.card ? `Options: ${i.card.options.join(' / ')}` : '', `Fighters: ${s.people.filter((p) => p.role === 'fighter').map((p) => `${p.name} ${p.age}`).join(', ')}`].filter(Boolean); };
createFeedback({ canvas: $('game'), params, commit: __BUILD_COMMIT__, game: document.title, enabled: !TEST || params.has('feedbacktest'),
  getFeedbackState: () => ({ gameTime: game.era ? `year ${game.era.year} of ${game.era.years}` : '-', summary: `${lines().slice(1).join('; ')}; seed ${seed}`.slice(0, 300) }),
  beforeCapture: () => { if (!field.isOpen()) return drawSnapshot($('game'), lines()); const f = field.canvas, c = $('game'); c.width = 960; c.height = Math.round((960 * f.height) / f.width) || 540; c.getContext('2d').drawImage(f, 0, 0, c.width, c.height); },
  pause: () => { const was = paused; paused = true; return () => { paused = was; }; } });

window.__era = { DATA, state: () => { const s = screen === 'start' ? null : game.era, i = s ? game.info() : {}; return { screen, seed, view: i.view ?? null, card: i.card ?? null, report: i.report ?? null, year: s?.year ?? null, gold: s?.gold ?? null, digest: s ? eraDigest(s) : null, field: field.state(), sheet: i.sheet ?? null, foe: s?.foes?.name ?? null }; },
  era: () => game.era, bot: () => game.bot(), field, at: (x, y) => { field.game.reveal(x, y); return field.game.board.pageXY(x, y); }, enter, leave, advance(ms) { for (let t = 0; t < ms / 1000 - 1e-9; t += STEP) step(STEP); }, ready: false };

await Promise.all([loadArt(), document.fonts.load('800 40px "Barlow Condensed"'), document.fonts.load('400 16px Barlow')]);
field.music('menu'); field.muteText(); dress(); drawStart(); $('loading').hidden = true; for (const b of document.querySelectorAll('button.mode')) b.disabled = false; window.__era.ready = true;
if (params.has('go')) enter();
if (!TEST) { let last = performance.now(); const loop = (t) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; if (!document.hidden) step(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
