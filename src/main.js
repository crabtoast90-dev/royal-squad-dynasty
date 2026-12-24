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
import { ERA8 } from './dynasty/era8.js';
import { eraDigest, newEra, choose } from './dynasty/sim.js';
import { eraOf } from './dynasty/eras.js';
import { sensibleBot } from './dynasty/bots.js';
import { store } from './save.js';
import { sampleEra } from './dynasty/sample.js';
import { createDynasty } from './view/dynasty.js';
import { drawSnapshot } from './view/snapshot.js';
import { createFightScreen } from './fight/screen.js';
import { createStage, figure, astro } from './vesper/stage.js';
import './vesper/theme.css';
import './vesper/vesper.css';

// Start screen picks a mode. Rules live in the sim (src/dynasty/); the view only shows what it holds.
//   ?mode=era       the eight-year era with real fights (the start screen's main entry)
//   ?mode=dynasty   the 20-year prototype before it: simulated battles
//   ?mode=sample    the same, starting at the first "The gift wakes" card (the sensible bot plays up to it)
//   ?year=N         with ?mode=era or dynasty: the sensible bot plays years 1 to N-1 first (a test hook)
const params = new URLSearchParams(location.search);
const TEST = params.has('test'); // ?test: the clock only moves when the check calls advance()
let seed = Number(params.get('seed') ?? 0) || (TEST ? 1 : 1 + Math.floor(Math.random() * 99999)); // ?seed=N picks the era; without it every visit is a new one
// Each mode has its own numbers and content; a ?tune name that only one of them has is ignored by the other.
const tuned = (d) => { try { return applyTune(d, params.get('tune')); } catch (e) { if (d === (params.get('mode') === 'dynasty' || params.get('mode') === 'sample' ? DATA : ERA8)) throw e; return d; } };
const OLD = tuned(DATA), NEW = tuned(ERA8);
let DYNASTY = NEW; // ?tune=pairing.bondThreshold:5 tries numbers by name
const MODES = ['era', 'dynasty', 'sample'];
const GAME_NAME = document.title;
const $ = (id) => document.getElementById(id);
const canvas = $('game');

const clock = createClock({ manual: TEST });
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const covered = () => !!document.querySelector('.sheet:not([hidden])');
const battle = createFightScreen({ data: NEW, isCovered: covered });
const parts = { root: $('card-root'), boardRoot: $('nextup'), yearEl: $('year'), now: () => clock.time, reducedMotion: () => reduced.matches };
const stage = createStage({ reducedMotion: parts.reducedMotion });
// Save and resume (Brian, 2026-12-23: "save and resume is crucial"): the eight-year era is saved in this browser after every pick.
// Not for a chosen seed, a skipped-ahead year or tried numbers, nor under ?test, unless the check asks for it (?savetest).
const SAVES = params.has('savetest') || (!TEST && !['seed', 'year', 'tune'].some((k) => params.has(k)));
let kept = true; // false when the browser would not store it: then leaving still asks first
function onSave(s, page) {
  if (!SAVES || !s) return;
  if (s.over) { kept = true; store.drop(); } else kept = store.put({ s, ...page });
}
const games = { era: createDynasty({ data: NEW, battle, stage, onAgain: () => { seed += 1; enter('era'); }, onSave, ...parts }) };
let game = games.era;

let screen = 'start';
battle.music('menu'); // starts at the first tap: browsers allow no sound before one
battle.muteText();
// The Vesper look covers the start screen and the eight-year era; the 20-year version keeps its own.
function dress(on) { document.body.classList.toggle('vesper', on); if (on && screen === 'start') document.body.dataset.tone = 'fire'; }
dress(true);
// The start screen: someone of the family you would play (or are playing), and the way back into a saved era.
let saved = null;
function drawStart() {
  saved = SAVES ? store.get() : null;
  try { paintStart(); } catch (e) { console.warn(`the save cannot be read: ${e.message}`); store.shelve(); saved = null; paintStart(); }
}
function paintStart() {
  const s = saved?.s ?? newEra(NEW, seed), F = s.people.filter((p) => p.role === 'fighter');
  $('start').querySelectorAll('.v-astro, .v-fig').forEach((e) => e.remove());
  $('start').insertAdjacentHTML('afterbegin', astro() + figure(NEW.content, F[seed % F.length]));
  $('resume').hidden = !saved; if (saved) $('resume').querySelector('span').textContent = `Year ${s.year} of ${s.years}, era ${eraOf(NEW, s.year)}. ${F.slice(0, 3).map((p) => p.name).join(', ')} and the rest are waiting.`;
  const era = document.querySelector('.mode[data-mode="era"]'); era.classList.toggle('old', !!saved); era.querySelector('b').textContent = saved ? 'Start again' : 'Raise a family'; era.classList.remove('ask');
  era.querySelector('span').textContent = saved ? 'A new family, from year 1.' : 'Raise the children, choose what your fighters learn, set the squad, and watch them use it. About 35 minutes an era; it saves as you go.';
}
drawStart();

// The era a mode starts from. Every era is the seed's era; skipping ahead uses the sensible bot, as Node does.
function startEra(mode) {
  if (mode === 'sample') return sampleEra(DYNASTY, seed);
  const s = newEra(DYNASTY, seed);
  const to = Number(params.get('year') ?? 1);
  while (!s.over && s.year < to) choose(DYNASTY, s, sensibleBot(DYNASTY, s));
  return s;
}

function enter(mode, from = null) {
  game.sheet.close();
  if (mode === 'era') { game = games.era; DYNASTY = NEW; } else { game = games.old ??= createDynasty({ data: OLD, ...parts }); DYNASTY = OLD; }
  screen = mode;
  dress(mode === 'era');
  battle.music(mode === 'era' ? 'menu' : null); // the 20-year version stays as it was
  $('start').hidden = true;
  $('table').hidden = false;
  $('back').hidden = false; calm();
  $('nextup').hidden = false;
  document.body.dataset.screen = mode;
  if (from) seed = from.s.seed;
  if (mode === 'era' && SAVES) store.claim();
  if (!from) return game.start(startEra(mode));
  try { game.start(from.s, from); } catch (e) { console.warn(`the save cannot be played on: ${e.message}`); store.shelve(); leave(); }
}

function leave() {
  game.sheet.close();
  game.stop();
  battle.music('menu'); battle.air('menu');
  screen = 'start';
  dress(true); stage.scene();
  if (!params.has('seed') && !TEST) seed = 1 + Math.floor(Math.random() * 99999); // a new family next time
  drawStart();
  delete document.body.dataset.screen;
  $('start').hidden = false;
  $('table').hidden = true;
  $('back').hidden = true;
  $('nextup').hidden = true;
}

for (const b of document.querySelectorAll('.mode[data-mode]')) b.addEventListener('click', () => {
  if (b.dataset.mode === 'era' && !b.classList.contains('ask')) drawStart(); // another tab may have played on
  if (b.dataset.mode === 'era' && saved && !b.classList.contains('ask')) { b.classList.add('ask'); b.querySelector('b').textContent = `Lose year ${saved.s.year}?`; b.querySelector('span').textContent = 'A new family takes the place of the saved one. Tap again to start.'; askedAt = performance.now(); return; }
  if (b.classList.contains('ask') && performance.now() - askedAt < 500) return; // a double click is not a yes
  enter(b.dataset.mode);
});
$('resume').addEventListener('click', () => { drawStart(); if (saved) enter('era', saved); });
addEventListener('storage', () => { // something changed in another tab
  if (!SAVES) return;
  if (screen === 'start') drawStart();
  else if (screen === 'era' && !store.mine()) { leave(); if (saved) $('resume').querySelector('span').textContent = 'Opened in another tab. Tap to play it here instead.'; }
});
// Leaving an era that is not being saved loses it, so the eight-year era asks once more. The 20-year version leaves at once, as before.
let asked = 0, askedAt = 0;
const calm = () => { clearTimeout(asked); asked = 0; $('back').textContent = '‹ Back'; $('back').classList.remove('ask'); };
$('back').addEventListener('click', () => {
  if (screen === 'era' && game.begun && !(SAVES && kept) && !asked) { $('back').textContent = 'Lose this family?'; $('back').classList.add('ask'); askedAt = performance.now(); asked = setTimeout(calm, 4000); return; }
  if (asked && performance.now() - askedAt < 500) return; // the second half of a double click is not a yes
  calm(); leave();
});
addEventListener('beforeunload', (e) => { if (!TEST && screen === 'era' && game?.begun && !(SAVES && kept)) e.preventDefault(); }); // the same for closing or reloading the page

const debug = params.has('debug') ? createDebugOverlay($('fps')) : null; // ?debug: FPS
let paused = false; // the feedback window pauses everything that runs through step()
function step(dt, seen = true) {
  if (paused) return;
  clock.tick(dt);
  if (screen !== 'start') { game.tick(); battle.update(dt, seen); }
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
  else if (i.report) lines.push(`The battle: ${i.report.win ? 'won' : 'lost'}`);
  else if (i.view === 'fight') lines.push(`Watching the fight: ${battle.state().watch?.callout ?? ''}`);
  if (i.picked) lines.push(`Last picked: ${i.picked}`);
  if (i.sheet) lines.push(i.sheet.kind === 'family' ? 'Open: the family view' : `Open: the character card of ${s.people.find((x) => x.id === i.sheet.id)?.name ?? 'a recruit'}`);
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
  const what = i.card ? `card ${i.card.title}${p ? ` (${p.name}, ${p.age})` : ''}` : i.view === 'lineup' ? 'the lineup' : i.view === 'fight' ? `the fight: ${battle.state().watch?.callout ?? ''}` : i.view === 'report' ? `battle report (${i.report.win ? 'won' : 'lost'})` : i.view;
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
  beforeCapture: () => {
    if (!battle.isOpen()) return drawSnapshot(canvas, summaryLines().filter(Boolean));
    const f = battle.canvas; canvas.width = 960; canvas.height = Math.round((960 * f.height) / f.width) || 540; canvas.getContext('2d').drawImage(f, 0, 0, canvas.width, canvas.height); // in a fight: the field itself
  },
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
      year: s?.year ?? null, picked: i.picked ?? null, digest: s ? eraDigest(s) : null,
      battle: battle.state(), begun: !!game?.begun, known: s?.people.filter((x) => x.known).map((x) => [x.name, x.known, x.fresh ?? [], x.order, x.at]) ?? null,
      sheet: i.sheet ?? null, // the character card or family view laid over the screen (A3): { kind, id, depth }
      roster: s ? s.people.filter((x) => ['fighter', 'child', 'elder'].includes(x.role)).map((x) => `${x.name} ${x.age} ${x.role}`) : null,
    };
  },
  stateText,
  feedback,
  setPlan: (plan) => game.setPlan(plan),
  enter,
  leave,
  // The sensible bot's next step on this screen: { wait: ms } during a beat, else the buttons to press.
  bot: () => (screen === 'start' ? { clicks: [`.mode[data-mode="era"]`] } : game.bot()),
  // Test clock: advance simulated time in fixed steps.
  advance(ms) {
    for (let t = 0; t < ms / 1000 - 1e-9; t += STEP) step(STEP, t + STEP >= ms / 1000 - 1e-9);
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
