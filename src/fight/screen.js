// The battle screen: royal-squad-combat's watch screen (its main.js and index.html), as a layer over the year.
// It shows a finished fight (kit.js realBattle) and decides nothing. open(rep, ...) plays it, then the results;
// "Continue" hands back to the year.
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import './theme.css';
import './fight.css';
import { PLAY } from '../combat/playback.js';
import { art, loadArt, place } from './art.js';
import { impact } from '../dynasty/kit.js';
import { createField } from './field.js';
import { createWatch } from './watch.js';
import { sound } from './sound.js';

const HTML = `
<div id="fs-wait">Loading the battlefield…</div>
<main id="fs-watch">
  <div id="fs-top"><b class="blue">Your squad</b><span id="fs-when"></span><b class="red" id="fs-foe-name"></b><span id="fs-seed"></span></div>
  <ol id="fs-strip" aria-label="Turn order"></ol>
  <div id="fs-stage"><canvas id="fs-game"></canvas><div id="fs-cutin" aria-hidden="true" hidden><i></i><div><img alt="" /></div><p><b></b><em></em><span></span></p></div><div id="fs-callout" role="status" hidden></div></div>
  <aside><div id="fs-card" hidden></div><h2>What is happening <small>Click a unit for its abilities</small></h2><ol id="fs-chain"></ol><h2>Log</h2><div id="fs-log" tabindex="0"></div></aside>
  <div id="fs-bar"><button id="fs-play" class="btn primary">Pause</button><button id="fs-step" class="btn">Step</button><span id="fs-speeds" class="seg" role="group" aria-label="Speed"></span><button id="fs-skip" class="btn">To the end</button><button class="btn mute"></button><span class="key"><i class="sq"></i>Regular <i class="di"></i>Reaction points<span class="tip">Tap a unit for details</span></span></div>
  <div id="fs-summary" tabindex="-1" hidden><div class="panel"><h2 id="fs-result"></h2><p id="fs-story"></p><div id="fs-tables"></div><div class="acts"><button id="fs-again" class="btn">Watch it again</button><button id="fs-see-log" class="btn">Look at the field and log</button><button id="fs-continue" class="btn primary">Continue</button></div></div></div>
</main>`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createFightScreen({ data, isCovered = () => false }) {
  const AB = data.combat.abilities;
  const root = document.createElement('div');
  root.id = 'fight'; root.className = 'fight'; root.hidden = true; root.innerHTML = HTML;
  document.body.append(root);
  const $ = (id) => root.querySelector(`#fs-${id}`);
  const canvas = $('game');
  let field = null, watch = null, now = null, speed = 1, playing = true, ready = false, failed = null, waiting = null;
  // The art loads behind the first cards, so the page opens fast; a fight that comes sooner waits for it.
  const tries = (n) => loadArt().catch((e) => { if (n <= 1) throw e; return new Promise((r) => setTimeout(r, 1500)).then(() => tries(n - 1)); });
  const loading = tries(4).then(() => Promise.all(['500 15px Barlow', '800 30px "Barlow Condensed"'].map((f) => document.fonts.load(f)))).then(() => { ready = true; waiting?.(); }).catch((e) => { failed = e; console.error(e.message); noArt(); });
  // no battlefield (a file would not load): say so and go on with the result, so nobody is stuck
  function noArt() { if (!failed || root.hidden) return; $('wait').innerHTML = '<div><p>The battlefield could not be loaded.</p><button class="btn primary" id="fs-no-art" type="button">See what happened</button></div>'; $('no-art').onclick = close; }

  function open(rep, { name, year, faceOf, onDone, stronger = [] }) {
    now = { rep, name, year, faceOf, onDone, stronger }; place(name).catch((e) => console.warn(e.message));
    root.hidden = false; document.body.classList.add('fighting');
    $('wait').hidden = ready;
    waiting = begin; document.activeElement?.blur(); noArt(); if (ready) begin();
  }
  function begin() {
    waiting = null; $('wait').hidden = true; $('summary').hidden = true; $('card').hidden = true; playing = true;
    field ??= createField(canvas); field.fit();
    $('foe-name').textContent = now.name; $('seed').textContent = `Year ${now.year}`;
    sound.music('battle');
    watch = createWatch({ data: data.combat, fight: now.rep.fight, field, $, plain: false, speed, onDone: summary, faceOf: now.faceOf, stronger: now.stronger });
    buttons();
  }
  function summary() {
    const { rep } = now, fight = rep.fight, w = fight.winner;
    sound.sting(w === 0); // the sting, then the quiet track under the results
    const rows = (s) => fight.units.filter((u) => u.side === s).map((u) => { const r = Object.entries(u.tally.uses).filter(([k]) => ['reaction', 'bond'].includes(AB[k]?.type)); return `<tr class="${u.alive ? '' : 'out'}"><th>${esc(u.name.replace(/^Red /, ''))}</th><td>${u.tally.damage}</td><td>${u.deeds.took}</td><td>${u.tally.healing}</td><td>${u.tally.kills}</td><td>${r.map(([k, n]) => AB[k].name + (n > 1 ? ` x${n}` : '')).join(', ') || 'none'}</td></tr>`; }).join('');
    const team = (s, n) => `<table class="${s ? 'red' : 'blue'}"><thead><tr><th>${esc(n)}</th><th>Damage</th><th>Taken</th><th>Healing</th><th>Kills</th><th>Reactions fired</th></tr></thead><tbody>${rows(s)}</tbody></table>`;
    const top = fight.units.filter((u) => !u.side).sort((a, b) => impact(b.tally) - impact(a.tally))[0], did = [[top.tally.damage, 'damage'], [top.tally.healing, 'healed'], [impact(top.tally) - top.tally.damage - top.tally.healing, 'blocked']].filter(([n]) => n).map(([n, x]) => `${n} ${x}`).join(', ');
    $('result').textContent = w === 0 ? 'Victory' : 'Defeat'; $('result').className = w === 0 ? 'good' : 'bad';
    $('story').textContent = `${w === null ? `Nobody could win, and it was stopped after ${fight.rounds} rounds: that counts as a loss.` : `${w ? now.name : 'Your squad'} won in round ${fight.rounds}, turn ${fight.turn}.`} Your best: ${top.name}${did ? `, ${did}` : ''}.`;
    $('tables').innerHTML = team(0, 'Your squad') + team(1, now.name);
    $('summary').hidden = false; buttons(); $('summary').focus({ preventScroll: true }); // the next Tab is on this panel, not behind it
  }
  function close() { const done = now?.onDone; watch = null; now = null; waiting = null; field?.clear(); root.hidden = true; document.body.classList.remove('fighting'); done?.(); }
  function buttons() {
    const over = !!watch?.state().finished; $('play').textContent = over ? 'Results' : playing ? 'Pause' : 'Play'; $('step').disabled = $('skip').disabled = over;
    for (const b of $('speeds').children) b.setAttribute('aria-pressed', String(+b.dataset.x === speed));
  }
  $('speeds').innerHTML = PLAY.speeds.map((x) => `<button class="btn" data-x="${x}">${x}x</button>`).join('');
  $('speeds').onclick = (e) => { const x = +e.target.dataset?.x; if (x) { speed = x; watch?.setSpeed(x); buttons(); } };
  const live = () => !root.hidden && !!watch && !isCovered();
  const toggle = () => { if (!live()) return; if (watch.state().finished) { $('summary').hidden = false; $('summary').focus({ preventScroll: true }); return; } playing = !playing; watch.play(playing); buttons(); };
  const step = () => { if (!live() || watch.state().finished) return; playing = false; watch.step(); buttons(); };
  $('play').onclick = toggle; $('step').onclick = step; $('skip').onclick = () => { watch?.skip(); buttons(); };
  $('again').onclick = begin; $('see-log').onclick = () => { $('summary').hidden = true; }; $('continue').onclick = close;
  canvas.addEventListener('click', (e) => { const r = canvas.getBoundingClientRect(); watch?.tap(((e.clientX - r.left) / r.width) * field.layout.w, ((e.clientY - r.top) / r.height) * field.layout.h); });
  addEventListener('keydown', (e) => { if (!live() || document.querySelector('#fb-window:not([hidden])') || /INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement?.tagName)) return; if (e.key === ' ') { e.preventDefault(); toggle(); } if (e.key === 'ArrowRight') step(); });
  addEventListener('keydown', (e) => { if (e.key !== 'm' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('#fb-window:not([hidden])') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return; sound.mute(!sound.muted); muteText(); }); // M mutes on every screen
  addEventListener('resize', () => { if (watch) { field.fit(); watch.resize(); } });
  // Sound: every .mute button in the game, and a click on any button in the setup or the fight.
  function muteText() { for (const b of document.querySelectorAll('.mute')) { const w = sound.muted ? 'Sound: off' : 'Sound: on'; if (b.id === 'mute') b.setAttribute('aria-label', w); else b.textContent = w; b.setAttribute('aria-pressed', String(!sound.muted)); } }
  document.addEventListener('click', (e) => { if (e.target.closest?.('.mute')) { sound.mute(!sound.muted); muteText(); } });
  // Every button ticks. Heard on the way down (capture), before a redraw takes the button off the page. Growth picks, fighters' places and To battle have their own sound.
  addEventListener('click', (e) => { const b = e.target.closest?.('.fight button, .vesper button'); if (b) sound.cue(b.matches('.option:not(.continue)') ? 'pick' : b.id === 'to-battle' ? 'march' : b.matches('.su-slot.mine') ? 'place' : 'tap'); }, true);
  // A clicked fight button lets go of the keyboard, so Space and the right arrow go on playing and stepping.
  root.addEventListener('click', (e) => { if (e.detail) e.target.closest('button')?.blur(); });
  // hovering answers too, softly (the Vesper look)
  document.addEventListener('pointerover', (e) => { const b = e.pointerType === 'mouse' && e.target.closest?.('.vesper :is(.option, .su-slot, .fighter, .rep-fighter, .btn.go, .mode)'); if (b && !b.contains(e.relatedTarget)) sound.cue('hover'); });
  muteText();

  return {
    open, muteText, loading, canvas,
    isOpen: () => !root.hidden,
    close: () => { if (now) now.onDone = null; if (!root.hidden) close(); },
    update: (dt, seen) => { if (!root.hidden && !isCovered()) watch?.update(dt * 1000, seen); },
    music: (name) => sound.music(name),
    play: (name) => sound.play(name), cue: (name) => sound.cue(name), air: (name) => sound.air(name),
    state: () => ({ ready, failed: failed?.message ?? null, open: !root.hidden, summary: !root.hidden && !!watch && !$('summary').hidden, playing, speed, watch: root.hidden ? null : watch?.state() ?? null, sound: sound.state(), portraits: Object.values(art.portraits).flat().length, drawn: art.drawn }),
  };
}
