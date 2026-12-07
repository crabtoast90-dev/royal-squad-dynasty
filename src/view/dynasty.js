// The dynasty screen: plays the era on rails, one screen per thing the sim is asking (DECISIONS.md,
// "The playable year"). s.pending picks the screen: a card, the lineup, or the battle (M2: every
// fighter's turn is the player's, an action then a target). The view adds only the battle report
// (from s.lastBattle, between the battle and the after-battle cards), the era's end, and the
// timing of beats: the reveal on The gift wakes and Coming of age (wait, ignite, deal the options
// in), the chosen option's glow before the next screen, and the fight's lines one by one after
// each pick (the foes' turns). Every beat runs on the game clock (now()), so ?test steps through
// it with __game.advance(ms); reduced motion skips the waits.
import { choose, lineupNeed } from '../dynasty/sim.js';
import { sensibleBot } from '../dynasty/bots.js';
import { renderCard, BEAT_CARDS } from './card-view.js';
import { renderLineup } from './lineup-view.js';
import { renderReport } from './report-view.js';
import { renderBoard } from './board-view.js';
import { renderBattle, snapshot, openingSnapshot, applyLine, beatContext, isActionLine } from './battle-view.js';
import { esc } from './shared.js';

export function createDynasty({ data, root, boardRoot, yearEl, now, reducedMotion }) {
  const B = data.ui.beat;
  const BT = data.ui.battle;
  const dur = (x) => (reducedMotion() ? 0 : x);
  let s = null;
  let report = null; // { rep, year, earned } while the battle report is on screen
  let fight = null; // the battle on screen: { b, year, before, ids, step: 'menu' | 'target' | 'beat' | 'over', action, vm, final, queue, qi, lineAt, line, fx, log }
  let sel = []; // the lineup being picked
  let beat = null; // { kind: 'reveal' | 'chosen', start, ... }
  let boardOpen = false;
  let picked = null; // the last option picked (for the feedback note)
  let shownAt = -1; // when the current screen appeared: input is ignored for a moment so a double tap cannot hit the next screen's button
  const botCache = new WeakMap(); // pending -> the sensible bot's pick (asked once per decision, as Node does)

  function start(era) {
    s = era;
    report = null;
    fight = null;
    if (s.pending?.type === 'battle') startFight(null);
    sel = [];
    beat = null;
    picked = null;
    show();
  }

  const view = () => (!s ? 'none' : report ? 'report' : fight ? 'battle' : s.over ? 'over' : s.pending?.type === 'lineup' ? 'lineup' : 'card');

  function show() {
    shownAt = now();
    const v = view();
    root.dataset.view = v;
    const y = report ? report.year : fight ? fight.year : s.year;
    yearEl.textContent = `Year ${y} of ${s.years}${v === 'battle' ? (fight.b.boss ? ' · The boss' : ' · The battle') : ''}`;
    boardRoot.hidden = v === 'battle'; // the fight needs the whole screen; the board is back after it
    if (v === 'battle') { drawFight(); window.scrollTo(0, 0); return; }
    if (v === 'report') renderReport(root, { data, s, rep: report.rep, earned: report.earned, onContinue });
    else if (v === 'lineup') renderLineup(root, { data, s, q: s.pending, sel, onToggle, onGo });
    else if (v === 'over') renderEraEnd();
    else {
      renderCard(root, { data, s, card: s.pending, onPick });
      if (BEAT_CARDS.has(s.pending.type) && dur(1)) beat = { kind: 'reveal', start: now(), card: s.pending };
      else beat = null;
      root.querySelector('.card')?.addEventListener('click', skipBeat);
    }
    paintBeat();
    drawBoard();
    window.scrollTo(0, 0);
  }

  function drawBoard() {
    const c = s?.pending;
    const hide = beat?.kind === 'reveal' && c ? { id: c.subject, level: c.type === 'giftwakes' ? 'gift' : 'all' } : null;
    renderBoard(boardRoot, { data, s, open: boardOpen, hide, onToggle: () => { boardOpen = !boardOpen; drawBoard(); } });
  }

  // ---- beats ----
  const revealLength = () => B.anticipation + B.ignite + B.dealIn;
  function paintBeat() {
    const card = root.querySelector('.card');
    if (!card) return;
    if (beat?.kind !== 'reveal') { card.dataset.beat = 'done'; card.style.setProperty('--ignite', 1); card.style.setProperty('--deal', 1); return; }
    const t = now() - beat.start;
    const clamp = (x) => Math.max(0, Math.min(1, x));
    const ignite = clamp((t - B.anticipation) / B.ignite);
    const deal = clamp((t - B.anticipation - B.ignite) / B.dealIn);
    card.dataset.beat = t < B.anticipation ? 'wait' : t < B.anticipation + B.ignite ? 'ignite' : t < revealLength() ? 'deal' : 'done';
    card.style.setProperty('--ignite', ignite.toFixed(3));
    card.style.setProperty('--deal', deal.toFixed(3));
    card.style.setProperty('--pulse', (0.5 - 0.5 * Math.cos(t * Math.PI * 2 / 1.2)).toFixed(3)); // the waiting frame breathes
    if (t >= revealLength()) { beat = null; card.dataset.beat = 'done'; drawBoard(); }
  }
  function skipBeat() {
    if (beat?.kind === 'reveal' && now() - beat.start < B.anticipation + B.ignite) beat.start = now() - B.anticipation - B.ignite; // a tap jumps to the end of the ignite
  }

  function tick() {
    if (!s) return;
    if (fight) { fightTick(); return; }
    if (beat?.kind === 'reveal') paintBeat();
    else if (beat?.kind === 'chosen' && now() - beat.start >= dur(B.chosenHold)) { const i = beat.i; beat = null; commit(i); }
  }

  // ---- input: every pick enters the sim as data ----
  function onPick(i) {
    if (beat || view() !== 'card' || !settled()) return;
    const o = s.pending.options[i];
    picked = o.label === 'Continue' || !o.label ? 'Continue' : o.label;
    root.querySelectorAll('.option').forEach((b) => { b.disabled = true; b.classList.toggle('chosen', Number(b.dataset.i) === i); });
    beat = { kind: 'chosen', start: now(), i };
    if (!dur(B.chosenHold)) tick();
  }
  function commit(i) {
    choose(data, s, i);
    show();
  }
  function onToggle(id) {
    if (!settled()) return;
    if (sel.includes(id)) sel = sel.filter((x) => x !== id);
    else if (sel.length < s.pending.size) sel = [...sel, id];
    renderLineup(root, { data, s, q: s.pending, sel, onToggle, onGo });
  }
  const settled = () => now() - shownAt >= B.inputHold; // not a motion: kept under reduced motion too
  function onGo(ids) {
    if (!settled()) return;
    const year = s.year;
    const before = Object.fromEntries(ids.map((id) => [id, [...s.people.find((p) => p.id === id).pendingDeeds, ...s.people.find((p) => p.id === id).traits]]));
    choose(data, s, ids);
    picked = `lineup ${ids.length}`;
    sel = [];
    if (s.pending?.type === 'battle') startFight({ year, before, ids });
    else toReport({ year, before, ids }); // a fight that ended before anyone could act
    show();
  }
  function toReport({ year, before, ids }) {
    const earned = {};
    for (const id of ids) {
      const p = s.people.find((x) => x.id === id);
      earned[id] = [...new Set([...p.pendingDeeds, ...p.traits])].filter((t) => !before[id].includes(t));
    }
    fight = null;
    report = { rep: s.lastBattle, year, earned };
  }

  // ---- the battle (M2) ----
  // The fight's lines since the last decision play one by one (a beat each), moving the screen's
  // copy of the state (vm) with them; at the next decision the screen shows the engine's exact state.
  function startFight(info) {
    const b = s.pending.battle;
    const ids = info?.ids ?? b.squad.map((f) => f.id);
    const before = info?.before ?? Object.fromEntries(ids.map((id) => { const p = s.people.find((x) => x.id === id); return [id, [...p.pendingDeeds, ...p.traits]]; }));
    fight = { b, year: info?.year ?? s.year, before, ids, step: 'menu', action: null, vm: snapshot(b), log: [b.log[0]], fx: {}, line: null };
    const opening = b.log.slice(1);
    if (opening.length) { const ctx = beatContext(data, b, 0, opening); beginBeat(openingSnapshot(b, ctx), opening, ctx, false); }
  }
  function beginBeat(vm, lines, ctx, draw = true) {
    Object.assign(fight, { step: 'beat', vm, ctx, queue: lines, qi: -1, lineAt: now(), line: null, fx: {} });
    shownAt = now(); // the second tap of a double tap on the pick cannot skip the beat unseen
    nextLine(draw);
  }
  // A fighter's own action line ("Round 2: Maud: Holy Light ...") is shorter than a foe's turn; Won/Lost has no beat (the result holds).
  const lineLength = (line) => (!line || /^(Won|Lost)/.test(line) ? 0 : dur(isActionLine(fight.vm, line) ? BT.actionLine : BT.foeLine));
  function nextLine(draw = true) {
    for (;;) {
      fight.qi++;
      fight.lineAt = now();
      if (fight.qi >= fight.queue.length) return endBeat(draw);
      const line = fight.queue[fight.qi];
      fight.line = line;
      fight.fx = applyLine(fight.vm, line, fight.ctx);
      fight.log.push(line);
      if (lineLength(line)) break;
    }
    if (draw) drawFight();
  }
  function endBeat(draw = true) {
    const b = fight.b;
    fight.fx = {};
    fight.line = null;
    fight.vm = snapshot(b);
    fight.lineAt = now();
    shownAt = now();
    if (b.over) {
      fight.step = 'over';
      picked = b.win ? 'battle won' : 'battle lost';
      if (!dur(BT.endHold)) { toReport(fight); if (draw) show(); return; }
    } else fight.step = 'menu';
    if (draw) drawFight();
  }
  function fightTick() {
    if (fight.step === 'beat') { if (now() - fight.lineAt >= lineLength(fight.line)) nextLine(); }
    else if (fight.step === 'over' && now() - fight.lineAt >= dur(BT.endHold)) { toReport(fight); show(); }
  }
  // A tap on the beat's line shows the rest of the lines at once.
  function skipFight() {
    if (fight?.step !== 'beat' || !settled()) return;
    for (;;) {
      fight.qi++;
      if (fight.qi >= fight.queue.length) return endBeat();
      const line = fight.queue[fight.qi];
      applyLine(fight.vm, line, fight.ctx);
      fight.log.push(line);
    }
  }
  function drawFight() {
    renderBattle(root, {
      data, s, b: fight.b, vm: fight.vm, step: fight.step, action: fight.action, line: fight.line, fx: fight.fx, log: fight.log,
      onAction, onTarget, onBack, onSkip: skipFight,
    });
    root.dataset.view = 'battle';
  }
  function onAction(action) {
    if (fight?.step !== 'menu' || !settled()) return;
    const a = fight.b.legal.find((x) => x.action === action);
    if (!a) return;
    if (a.targetKind === 'none') { act({ action }); return; }
    fight.step = 'target';
    fight.action = action;
    shownAt = now(); // a double tap on the action cannot land on a target
    drawFight();
  }
  function onTarget(id) {
    if (fight?.step !== 'target' || !settled()) return;
    act({ action: fight.action, target: id });
  }
  function onBack() {
    if (fight?.step !== 'target' || !settled()) return;
    fight.step = 'menu';
    fight.action = null;
    shownAt = now();
    drawFight();
  }
  function act(choice) {
    const b = fight.b;
    const vm = snapshot(b);
    const from = b.log.length;
    const fromEvent = b.events.length;
    const who = b.squad.find((f) => f.id === b.turn)?.name;
    const name = b.menu.find((m) => m.action === choice.action)?.name ?? choice.action;
    choose(data, s, choice);
    picked = `${who}: ${name}${choice.target ? ` on ${choice.target}` : ''}`;
    fight.action = null;
    beginBeat(vm, b.log.slice(from), beatContext(data, b, fromEvent, b.log.slice(from)));
  }

  // The era's end (A2 builds the full summary and saving): how the boss fight went.
  function renderEraEnd() {
    const last = s.lastBattle;
    const boss = last?.boss ? last : null;
    root.innerHTML = `<section class="report era-end" data-type="era-end" data-result="${boss ? (boss.win ? 'won' : 'lost') : 'none'}">
      <header class="ribbon card-title"><h2>The era ends</h2></header>
      <div class="result ${boss?.win ? 'won' : 'lost'}">${boss ? (boss.win ? 'The boss fell' : 'The boss won') : 'No boss fought'}</div>
      ${boss ? `<section class="reveal rep-lines"><div class="reveal-label">Year ${boss.year}: the boss fight</div><p>${esc(boss.win ? `Won in ${boss.rounds} rounds.` : `Lost in round ${boss.rounds}.`)}${boss.fighters.filter((f) => f.bossKill).map((f) => ` ${esc(f.name)} landed the killing blow.`).join('')}</p><p>Fielded: ${boss.fighters.map((f) => esc(f.name) + (f.downed ? ' (downed)' : '')).join(', ')}.</p></section>` : ''}
      <p class="placeholder-flag">the full end-of-era summary and saving come next</p>
    </section>`;
  }
  function onContinue() {
    if (!settled()) return;
    report = null;
    show();
  }

  // ---- for the check: the sensible bot's next step, as buttons to press ----
  function bot() {
    const v = view();
    if (!settled()) return { wait: Math.ceil((B.inputHold - (now() - shownAt)) * 1000) + 20, view: v };
    if (beat) return { wait: Math.ceil(((beat.kind === 'reveal' ? revealLength() : B.chosenHold) - (now() - beat.start)) * 1000) + 20, view: v };
    if (v === 'report') return { view: v, clicks: ['#continue'] };
    if (v === 'battle') {
      if (fight.step === 'beat') return { wait: Math.max(20, Math.ceil((lineLength(fight.line) - (now() - fight.lineAt)) * 1000) + 20), view: v, step: 'beat' };
      if (fight.step === 'over') return { wait: Math.max(20, Math.ceil((BT.endHold - (now() - fight.lineAt)) * 1000) + 20), view: v, step: 'over' };
      const q = s.pending;
      if (!botCache.has(q)) botCache.set(q, sensibleBot(data, s));
      const pick = botCache.get(q);
      if (fight.step === 'menu') return { view: v, step: 'action', pick, final: pick.target === undefined, clicks: [`.act[data-action="${pick.action}"]`] };
      if (fight.action !== pick.action) return { view: v, step: 'back', pick, final: false, clicks: ['#battle-back'] };
      return { view: v, step: 'target', pick, final: true, clicks: [`.unit[data-id="${pick.target}"]`] };
    }
    if (v === 'over' || v === 'none') return { view: v, clicks: [] };
    const q = s.pending;
    if (!botCache.has(q)) botCache.set(q, sensibleBot(data, s));
    const pick = botCache.get(q);
    if (v === 'lineup') {
      const clicks = [...sel.filter((id) => !pick.includes(id)), ...pick.filter((id) => !sel.includes(id))].map((id) => `.fighter[data-id="${id}"]`);
      return { view: v, pick, need: lineupNeed(q), clicks: [...clicks, '#to-battle'] };
    }
    return { view: v, pick, clicks: [`.option[data-i="${pick}"]`] };
  }

  function info() {
    const c = s?.pending;
    return {
      view: view(),
      beat: beat?.kind ?? null,
      year: s?.year ?? null,
      card: view() === 'card' ? { type: c.type, title: c.title, subject: c.subject ?? null, options: c.options.map((o) => o.label) } : null,
      lineup: view() === 'lineup' ? { available: c.available, picked: [...sel] } : null,
      report: report ? { year: report.year, win: report.rep.win } : null,
      battle: fight ? battleInfo() : null,
      era: view() === 'over' ? { boss: s.lastBattle?.boss ? s.lastBattle.win : null, text: root.querySelector('.result')?.textContent ?? null } : null,
      picked,
    };
  }

  // What the battle screen shows (the check compares it with Node's engine at every decision).
  function battleInfo() {
    const { vm, b } = fight;
    const deciding = fight.step === 'menu' || fight.step === 'target';
    return {
      step: fight.step, action: fight.action, line: fight.line, boss: b.boss, round: vm.round, points: vm.points, cap: vm.cap, turn: deciding ? vm.turn : null,
      strip: vm.strip.map((x) => x.id), legal: deciding ? b.legal.map((a) => ({ action: a.action, targets: a.targets })) : [],
      menu: fight.step === 'menu' ? b.menu.map((m) => ({ action: m.action, ok: m.ok })) : [],
      intents: Object.fromEntries(vm.foes.filter((e) => !e.dead).map((e) => [e.id, e.intent])), announced: vm.announced,
      squad: vm.squad.map((f) => ({ id: f.id, hp: f.hp, shield: Math.round(f.shield), up: f.up, immune: !!f.immune })), foes: vm.foes.map((e) => ({ id: e.id, hp: e.hp, slowed: !!e.slowed, frozen: !!e.frozen })),
      over: vm.over, win: vm.win, logLines: fight.log.length,
    };
  }

  return { start, tick, bot, info, get era() { return s; }, show };
}
