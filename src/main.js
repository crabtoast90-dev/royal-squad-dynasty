import { createFeedback } from './feedback.js'; // first, so it sees every console error from the start
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/eb-garamond/latin-400.css';
import '@fontsource/eb-garamond/latin-400-italic.css';
import '@fontsource/eb-garamond/latin-600.css';
import '@fontsource/eb-garamond/latin-700.css';
import { createClock, STEP } from './clock.js';
import { createDebugOverlay } from './debug.js';
import { applyTune } from './tune.js';
import { DYNASTY as DATA } from './dynasty/data.js';
import { eraDigest } from './dynasty/sim.js';
import { sampleEra } from './dynasty/sample.js';
import { renderCard } from './view/card-view.js';
import { renderLook } from './view/look-mockups.js'; // C0 look mockups (?mode=look&dir=1|2|3)
import { drawSnapshot } from './view/snapshot.js';

// Start screen picks a mode. Rules live in the sim (src/dynasty/); this file only shows what it holds.
const params = new URLSearchParams(location.search);
const TEST = params.has('test'); // ?test: the clock only moves when the check calls advance()
const seed = Number(params.get('seed') ?? 1); // ?seed=N picks the era
const DYNASTY = applyTune(DATA, params.get('tune')); // ?tune=pairing.bondThreshold:5 tries numbers by name
const MODES = ['sample', 'look'];
const GAME_NAME = document.title;
const $ = (id) => document.getElementById(id);
const canvas = $('game');

let screen = 'start';
let era = null; // the sim state on screen
let picked = null;
let lookDir = [1, 2, 3].includes(Number(params.get('dir'))) ? Number(params.get('dir')) : 1; // ?dir picks the look mockup
let lookView = null;

function enter(mode) {
  screen = mode;
  picked = null;
  era = sampleEra(DYNASTY, seed);
  $('start').hidden = true;
  $('table').hidden = false;
  $('back').hidden = false;
  $('picked').hidden = true;
  $('year').textContent = `Year ${era.year} of ${era.years}`;
  document.body.dataset.screen = mode;
  if (mode === 'look') lookView = renderLook($('card-root'), { data: DYNASTY, s: era, card: era.pending, dir: lookDir, onPick, onDir: setLookDir, onAgain: () => enter('look') });
  else renderCard($('card-root'), { data: DYNASTY, s: era, card: era.pending, onPick });
  window.scrollTo(0, 0);
}

function onPick(i) {
  const o = era.pending.options[i];
  picked = o.label;
  if (screen === 'look') return lookView.showPicked(i);
  for (const b of document.querySelectorAll('.option')) { b.disabled = true; b.classList.toggle('chosen', Number(b.dataset.i) === i); b.blur(); }
  const box = $('picked');
  box.hidden = false;
  box.innerHTML = `Picked: <b></b>. The sample ends here; the full year comes in the next build. <br><button class="btn" id="again" type="button">Show it again</button>`;
  box.querySelector('b').textContent = o.label;
  $('again').onclick = () => enter(screen);
  box.scrollIntoView({ block: 'nearest' });
}

function setLookDir(n) {
  lookDir = n;
  const q = new URLSearchParams(location.search);
  q.set('dir', n);
  history.replaceState(null, '', `?${q.toString().replace(/=(&|$)/g, '$1')}`);
  enter('look');
}

function leave() {
  screen = 'start';
  delete document.body.dataset.screen;
  era = null;
  $('start').hidden = false;
  $('table').hidden = true;
  $('back').hidden = true;
}

for (const b of document.querySelectorAll('.mode')) b.addEventListener('click', () => enter(b.dataset.mode));
$('back').addEventListener('click', leave);

const clock = createClock({ manual: TEST });
const debug = params.has('debug') ? createDebugOverlay($('fps')) : null; // ?debug: FPS
let paused = false; // the feedback window pauses everything that runs through step()
function step(dt) {
  if (paused) return;
  clock.tick(dt);
}

function summaryLines() {
  if (!era?.pending) return [GAME_NAME, `screen ${screen}`];
  const c = era.pending;
  const p = era.people.find((x) => x.id === c.subject);
  const roster = era.people.filter((x) => x.role === 'fighter').map((x) => `${x.name} ${x.age}`).join(', ');
  return [`${GAME_NAME}: year ${era.year} of ${era.years}`, c.title, p ? `${p.name}, age ${p.age}, ${DYNASTY.content.HOUSES[p.house]?.name}` : '', `Options: ${c.options.map((o) => o.label).join(' / ')}`, picked ? `Picked: ${picked}` : '', `Fighters: ${roster}`];
}

// FEEDBACK NOTES: the year, the roster and the current card.
function getFeedbackState() {
  if (!era) return { gameTime: '-', summary: `screen ${screen}` };
  const c = era.pending;
  const p = era.people.find((x) => x.id === c?.subject);
  const counts = ['fighter', 'child', 'elder'].map((r) => era.people.filter((x) => x.role === r).length);
  return {
    gameTime: `year ${era.year} of ${era.years}`,
    summary: `screen ${screen}${screen === 'look' ? ` ${lookDir}` : ''}; card ${c?.title ?? '-'}${p ? ` (${p.name}, ${p.age})` : ''}${picked ? `, picked ${picked}` : ''}; roster ${counts[0]} fighters, ${counts[1]} children, ${counts[2]} elders`.slice(0, 160),
  };
}
// ?test hides the feedback button and the N key; ?test&feedbacktest turns them on for the check.
const feedback = createFeedback({
  canvas,
  params,
  commit: typeof __BUILD_COMMIT__ === 'string' ? __BUILD_COMMIT__ : 'unknown',
  game: GAME_NAME,
  enabled: !TEST || params.has('feedbacktest'),
  getFeedbackState,
  beforeCapture: () => drawSnapshot(canvas, summaryLines().filter(Boolean)),
  pause: () => {
    const was = paused;
    paused = true;
    return () => { paused = was; };
  },
});

function stateText() {
  const lines = [`screen: ${screen}; seed ${seed}; test clock ${TEST ? `on (${clock.time.toFixed(2)} s)` : 'off'}${params.get('tune') ? `; tune ${params.get('tune')}` : ''}`];
  if (era) lines.push(...summaryLines().filter(Boolean));
  return lines.join('\n');
}

window.__game = {
  state: () => ({
    screen, loaded: true, seed, paused, time: clock.time, look: screen === 'look' ? lookDir : null,
    card: era?.pending ? { type: era.pending.type, title: era.pending.title, subject: era.pending.subject, options: era.pending.options.map((o) => o.label) } : null,
    year: era?.year ?? null, picked, digest: era ? eraDigest(era) : null,
  }),
  stateText,
  feedback,
  enter,
  leave,
  // Test clock: advance simulated time in fixed steps.
  advance(ms) {
    for (let t = 0; t < ms / 1000 - 1e-9; t += STEP) step(STEP);
  },
};

$('loading').hidden = true;
for (const b of document.querySelectorAll('.mode')) b.disabled = false;
const start = params.get('mode'); // ?mode=sample skips the start screen
if (MODES.includes(start)) enter(start);

if (!TEST) {
  let last = performance.now();
  const loop = (t) => {
    step(Math.min(0.1, (t - last) / 1000));
    last = t;
    debug?.frame();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
