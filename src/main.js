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
import { eraDigest, newEra, choose } from './dynasty/sim.js';
import { sensibleBot } from './dynasty/bots.js';
import { sampleEra } from './dynasty/sample.js';
import { createDynasty } from './view/dynasty.js';
import { drawSnapshot } from './view/snapshot.js';

// Start screen picks a mode. Rules live in the sim (src/dynasty/); the view only shows what it holds.
//   ?mode=dynasty   play the era on rails, year by year (the start screen's main entry)
//   ?mode=sample    the same, starting at the first "The gift wakes" card (the sensible bot plays up to it)
//   ?year=N         with ?mode=dynasty: the sensible bot plays years 1 to N-1 first (a test hook)
const params = new URLSearchParams(location.search);
const TEST = params.has('test'); // ?test: the clock only moves when the check calls advance()
const seed = Number(params.get('seed') ?? 1); // ?seed=N picks the era
const DYNASTY = applyTune(DATA, params.get('tune')); // ?tune=pairing.bondThreshold:5 tries numbers by name
const MODES = ['dynasty', 'sample'];
const GAME_NAME = document.title;
const $ = (id) => document.getElementById(id);
const canvas = $('game');

const clock = createClock({ manual: TEST });
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const game = createDynasty({ data: DYNASTY, root: $('card-root'), boardRoot: $('nextup'), yearEl: $('year'), now: () => clock.time, reducedMotion: () => reduced.matches });

let screen = 'start';

// The era a mode starts from. Every era is the seed's era; skipping ahead uses the sensible bot, as Node does.
function startEra(mode) {
  if (mode === 'sample') return sampleEra(DYNASTY, seed);
  const s = newEra(DYNASTY, seed);
  const to = Number(params.get('year') ?? 1);
  while (!s.over && s.year < to) choose(DYNASTY, s, sensibleBot(DYNASTY, s));
  return s;
}

function enter(mode) {
  screen = mode;
  $('start').hidden = true;
  $('table').hidden = false;
  $('back').hidden = false;
  $('nextup').hidden = false;
  document.body.dataset.screen = mode;
  game.start(startEra(mode));
}

function leave() {
  screen = 'start';
  delete document.body.dataset.screen;
  $('start').hidden = false;
  $('table').hidden = true;
  $('back').hidden = true;
  $('nextup').hidden = true;
}

for (const b of document.querySelectorAll('.mode')) b.addEventListener('click', () => enter(b.dataset.mode));
$('back').addEventListener('click', leave);

const debug = params.has('debug') ? createDebugOverlay($('fps')) : null; // ?debug: FPS
let paused = false; // the feedback window pauses everything that runs through step()
function step(dt) {
  if (paused) return;
  clock.tick(dt);
  if (screen !== 'start') game.tick();
}

function summaryLines() {
  const s = game.era;
  if (screen === 'start' || !s) return [GAME_NAME, `screen ${screen}`];
  const i = game.info();
  const fighters = s.people.filter((x) => x.role === 'fighter').map((x) => `${x.name} ${x.age}`).join(', ');
  const lines = [`${GAME_NAME}: year ${s.year} of ${s.years}`];
  if (i.card) {
    const p = s.people.find((x) => x.id === i.card.subject);
    lines.push(i.card.title, p ? `${p.name}, age ${p.age}, ${DYNASTY.content.HOUSES[p.house]?.name}` : '', `Options: ${i.card.options.join(' / ')}`);
  } else if (i.lineup) lines.push('The lineup', `Picked so far: ${i.lineup.picked.map((id) => s.people.find((x) => x.id === id)?.name).join(', ') || 'nobody'}`);
  else if (i.battle) lines.push(`The battle, round ${i.battle.round}: ${i.battle.points} points`, i.battle.line ?? (i.battle.turn ? `${s.people.find((x) => x.id === i.battle.turn)?.name}'s turn` : ''));
  else if (i.report) lines.push(`The battle: ${i.report.win ? 'won' : 'lost'}`);
  if (i.picked) lines.push(`Last picked: ${i.picked}`);
  lines.push(`Fighters: ${fighters}`);
  return lines;
}

// FEEDBACK NOTES: the year, the roster and the current card or screen.
function getFeedbackState() {
  const s = game.era;
  if (screen === 'start' || !s) return { gameTime: '-', summary: `screen ${screen}` };
  const i = game.info();
  const p = i.card ? s.people.find((x) => x.id === i.card.subject) : null;
  const counts = ['fighter', 'child', 'elder'].map((r) => s.people.filter((x) => x.role === r).length);
  const what = i.card ? `card ${i.card.title}${p ? ` (${p.name}, ${p.age})` : ''}` : i.view === 'lineup' ? 'the lineup' : i.view === 'report' ? `battle report (${i.report.win ? 'won' : 'lost'})` : i.view === 'battle' ? `battle round ${i.battle.round}, ${i.battle.points} points${i.battle.turn ? `, ${s.people.find((x) => x.id === i.battle.turn)?.name}'s turn` : ''}` : i.view;
  return {
    gameTime: `year ${s.year} of ${s.years}`,
    summary: `screen ${screen}; ${what}${i.picked ? `, last picked ${i.picked}` : ''}; roster ${counts[0]} fighters, ${counts[1]} children, ${counts[2]} elders`.slice(0, 160),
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
  if (screen !== 'start') lines.push(...summaryLines().filter(Boolean));
  return lines.join('\n');
}

window.__game = {
  state: () => {
    const s = screen === 'start' ? null : game.era;
    const i = s ? game.info() : {};
    return {
      screen, loaded: true, seed, paused, time: clock.time,
      view: i.view ?? null, beat: i.beat ?? null, card: i.card ?? null, lineup: i.lineup ?? null, report: i.report ?? null,
      battle: i.battle ?? null, era: i.era ?? null, // M2: the battle screen's state (step, points, legal actions, intents, health); the era's end
      year: s?.year ?? null, picked: i.picked ?? null, digest: s ? eraDigest(s) : null,
      roster: s ? s.people.filter((x) => ['fighter', 'child', 'elder'].includes(x.role)).map((x) => `${x.name} ${x.age} ${x.role}`) : null,
    };
  },
  stateText,
  feedback,
  enter,
  leave,
  // The sensible bot's next step on this screen: { wait: ms } during a beat, else the buttons to press.
  bot: () => (screen === 'start' ? { clicks: [`.mode[data-mode="dynasty"]`] } : game.bot()),
  // Test clock: advance simulated time in fixed steps.
  advance(ms) {
    for (let t = 0; t < ms / 1000 - 1e-9; t += STEP) step(STEP);
  },
};

$('loading').hidden = true;
for (const b of document.querySelectorAll('.mode')) b.disabled = false;
const start = params.get('mode'); // ?mode=dynasty (or sample) skips the start screen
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
