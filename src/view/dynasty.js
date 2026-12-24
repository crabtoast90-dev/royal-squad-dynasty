// The dynasty screen: plays the era on rails, one screen per thing the sim is asking (DECISIONS.md,
// "The playable year"). s.pending picks the screen: a card, or the lineup. The view adds only the
// battle report (from s.lastBattle, between the lineup and the after-battle cards) and the timing
// of beats: the reveal on The gift wakes and Coming of age (wait, ignite, deal the options in) and
// the chosen option's glow before the next screen. Every beat runs on the game clock (now()), so
// ?test steps through it with __game.advance(ms); reduced motion skips the waits.
import { choose, advance, lineupNeed, handOut, afterPick } from '../dynasty/sim.js';
import { sensibleBot } from '../dynasty/bots.js';
import { renderCard, rateMove, BEAT_CARDS } from './card-view.js';
import { renderLineup } from './lineup-view.js';
import { renderReport } from './report-view.js';
import { renderBoard } from './board-view.js';
import { createSheet } from './character-view.js';
import { openSetup, renderSetup } from './setup-view.js';
import { renderAftermath, renderEraEnd } from './aftermath-view.js';
import { realBattle, fighterStats } from '../dynasty/kit.js';
import { actionText } from '../dynasty/action-text.js';
import { portraitFile, kidArt } from './portrait.js';
import { eraOf } from '../dynasty/eras.js';
import { giftsShown, signsOf, signHtml, statGrade } from './shared.js';
import { tone, figureSrc } from '../vesper/stage.js';
import { goldHtml } from './gear-view.js';
import { PLACES } from '../fight/art.js';

// battle: the battle screen (src/fight/screen.js), for the eight-year era; null for the 20-year one.
export function createDynasty({ data, root, boardRoot, yearEl, now, reducedMotion, battle = null, stage = null, onAgain = () => {}, onSave = () => {} }) {
  const B = data.ui.beat;
  const dur = (x) => (reducedMotion() ? 0 : x);
  let s = null;
  let report = null; // { rep, year, earned } while the battle report is on screen
  let sel = []; // the lineup being picked
  let setup = null; // eight-year era: the setup on screen { q, plan, notes, sel }
  let fighting = null; // ...and the fight being watched { plan, rep }: the sim hears of it when it is over
  let beat = null; // { kind: 'reveal' | 'chosen', start, ... }
  let boardOpen = false;
  let picked = null; // the last option picked (for the feedback note)
  let shownAt = -1; // when the current screen appeared: input is ignored for a moment so a double tap cannot hit the next screen's button
  const botCache = new WeakMap(); // pending -> the sensible bot's pick (asked once per decision, as Node does)
  // The character card and family view (A3): laid over any screen, never during a beat (a card
  // could otherwise show a gift before its reveal plays, or a pick that is about to land).
  const sheet = createSheet({ data, getEra: () => s, canOpen: () => !!s && !beat && ((data.grid && view() === 'lineup') || settled()), canGive: () => !!s && !s.over && !fighting && !beat, onGear: () => { keep(); if (view() === 'lineup') { if (data.grid) battle.refresh(); else drawSetup(); } else if (view() === 'card') { renderCard(root, { data, s, card: s.pending, onPick }); paintBeat(); } else if (view() === 'eraend') { const y = window.scrollY; drawEraTurn(); window.scrollTo(0, y); } } });
  const familyBtn = document.createElement('button');
  familyBtn.id = 'family-open';
  familyBtn.className = 'btn';
  familyBtn.type = 'button';
  familyBtn.dataset.family = '';
  familyBtn.textContent = 'Family';

  // What closing the page now would lose: the era, and the after-fight page or the fight on screen. A fight is kept as the squad that
  // was sent in, and plays again from its start with the same result, so closing the page never undoes one.
  const keep = () => onSave(s, { report, fight: fighting?.plan ?? null });
  function start(era, { report: page = null, fight = null } = {}) {
    document.getElementById('family-open')?.remove();
    yearEl.parentElement.append(familyBtn);
    sheet.close();
    sheet.mount(true);
    fighting = null;
    battle?.close();
    setup = null;
    s = era;
    if (stage) setTimeout(() => { for (const src of kidArt) new Image().src = src; for (const p of era.people) if (p.age >= 15 || p.role !== 'child') new Image().src = figureSrc(data.content, p); }, 1200); // the large figures, ahead of time
    report = page;
    sel = [];
    beat = null;
    picked = null;
    show();
    if (fight) { fightNow(fight); keep(); }
  }

  function stop() { stage?.endRite(); sheet.close(); sheet.mount(false); beat = null; fighting = null; battle?.close(); s = null; }

  const view = () => (!s ? 'none' : beat?.kind === 'born' ? 'scene' : beat?.kind === 'wed' ? 'wedding' : fighting ? 'fight' : report ? 'report' : s.over ? 'over' : s.pending?.type === 'lineup' ? 'lineup' : s.pending?.type === 'eraend' ? 'eraend' : 'card');

  const drawEraTurn = () => renderEraEnd(root, { data, s, card: s.pending, onAgain: () => { if (!settled()) return; choose(data, s, 0); show(); } });
  function show() {
    shownAt = now();
    const v = view();
    root.dataset.view = v;
    const wedding = v === 'card' && data.real && stage && dur(1) && s.pending.type === 'wedorparted' && s.pending.result === 'wed';
    yearEl.textContent = `Year ${report ? report.year : s.year} of ${s.years}`; if (data.real && !data.grid) yearEl.insertAdjacentHTML('beforeend', `<i class="yr-era"> · Era ${eraOf(data, report ? report.year : s.year)}</i>`); if (data.real) yearEl.insertAdjacentHTML('beforeend', goldHtml(s.gold));
    battle?.music('menu'); battle?.air('soft'); // every screen outside the fight (Brian, 2026-12-23: "some screens with no music, lets fix that")
    if (v === 'report' && data.real) battle?.cue('card');
    if (v === 'lineup' && data.grid) { root.innerHTML = ''; setup = { plan: [], notes: [], sel: null }; battle.place({ data, s, onGo: onFight }); } // the grid era: placing the squad is on the board itself
    else if (v === 'report' && data.real) (battle?.report ?? renderAftermath)(root, { data, s, rep: report.rep, year: report.year, earned: report.earned, news: report.news, newTraits: report.newTraits, onContinue });
    else if (v === 'over' && data.real) { battle?.cue(s.metrics.boss ? 'won' : 'lost'); renderEraEnd(root, { data, s, onAgain }); }
    else if (v === 'eraend') { battle?.cue(s.pending.win ? 'won' : 'lost'); drawEraTurn(); }
    else if (v === 'lineup' && data.real) { setup = { q: s.pending, ...openSetup(data, s, s.pending) }; battle?.air('menu'); drawSetup(); }
    else if (v === 'report') renderReport(root, { data, s, rep: report.rep, earned: report.earned, onContinue });
    else if (v === 'lineup') renderLineup(root, { data, s, q: s.pending, sel, onToggle, onGo });
    else if (v === 'over') root.innerHTML = '<section class="report"><header class="ribbon card-title"><h2>The era ends</h2></header><p class="placeholder-flag">The boss and the end-of-era summary come in the next build (A2).</p></section>';
    else {
      renderCard(root, { data, s, card: s.pending, onPick });
      if (BEAT_CARDS.has(s.pending.type) && dur(1)) beat = { kind: 'reveal', start: now(), card: s.pending };
      else beat = null;
      const c = s.pending, own = { stepsdown: 'stepsdown', wedorparted: c.result, downed: c.dies && 'fallen' }[c.type];
      if (data.real && !wedding) { battle?.cue(beat ? 'wait' : own || 'card'); if (beat || c.dies) battle?.air('dark'); }
      root.querySelector('.card')?.addEventListener('click', skipBeat);
      if (data.real) moreBelow(root);
    }
    if (stage) { // the screen's one color, and the cut between screens
      const p = v === 'card' && s.pending.subject ? s.people.find((x) => x.id === s.pending.subject) : null;
      tone(v === 'card' && s.pending.dies ? ['loss'] : v === 'card' ? (beat ? [] : p ? giftsShown(p) : ['spoils', 'shop'].includes(s.pending.type) ? ['light'] : s.pending.type === 'rally' ? ['loss'] : ['training', 'secondchance'].includes(s.pending.type) ? ['storm'] : []) : v === 'lineup' ? ['fire'] : v === 'report' ? [report.rep.win ? 'light' : 'loss'] : v === 'over' ? [s.metrics.boss ? 'light' : 'loss'] : v === 'eraend' ? [s.pending.win ? 'light' : 'loss'] : []);
      stage.scene(data.real && ['lineup', 'report'].includes(v) ? PLACES[s.foes?.name] : undefined);
      stage.enter(root, v === 'card' && p ? p.id : `${v}${s.pending?.type ?? ''}`);
    }
    paintBeat();
    drawBoard();
    window.scrollTo(0, 0);
    keep();
    if (wedding) wed();
  }

  function drawSetup() {
    renderSetup(root, { data, s, q: s.pending, ui: setup, redraw: drawSetup, onGo: onFight, onGear: keep });
  }

  function drawBoard() {
    const c = s?.pending;
    const hide = beat?.kind === 'reveal' && c ? { id: c.subject, level: c.type === 'giftwakes' ? 'gift' : 'all' } : null;
    boardRoot.hidden = !!s?.over && data.real; // nothing is next once the era is over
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
    if (data.real && ignite > 0 && !beat.lit) { beat.lit = true; const p = s.people.find((x) => x.id === beat.card.subject); battle?.cue(beat.card.type === 'giftwakes' ? p.genes.expressed[0] : 'comingofage'); battle?.air('soft'); }
    card.dataset.beat = t < B.anticipation ? 'wait' : t < B.anticipation + B.ignite ? 'ignite' : t < revealLength() ? 'deal' : 'done';
    card.style.setProperty('--ignite', ignite.toFixed(3));
    card.style.setProperty('--deal', deal.toFixed(3));
    if (stage && t >= B.anticipation) tone(beat.card.type === 'giftwakes' || beat.card.type === 'comingofage' ? s.people.find((x) => x.id === beat.card.subject).genes.expressed : []);
    card.style.setProperty('--pulse', (0.5 - 0.5 * Math.cos(t * Math.PI * 2 / 1.2)).toFixed(3)); // the waiting frame breathes
    if (t >= revealLength()) { beat = null; if (B.burst) dealt = now() - B.inputHold / 2; card.dataset.beat = 'done'; drawBoard(); }
  }
  function skipBeat() {
    if (beat?.kind === 'reveal') early = now();
    if (beat?.kind === 'reveal' && now() - beat.start < B.anticipation + B.ignite) beat.start = now() - B.anticipation - B.ignite; // a tap jumps to the end of the ignite
  }

  function tick() {
    if (!s) return;
    if (beat?.kind === 'reveal') paintBeat();
    else if (beat?.kind === 'chosen' && now() - beat.start >= dur(B.chosenHold)) { const i = beat.i; beat = null; if (!startRite(i)) commit(i); }
    else if (beat?.kind === 'born' && now() - beat.start >= B.born) { beat = null; stage.endRite(); show(); }
    else if (beat?.kind === 'wed' && now() - beat.start >= B.wed) { beat = null; picked = 'Continue'; stage.endRite(); commit(0); }
    else if (beat?.kind === 'rite' && now() - beat.start >= B.rite) { const i = beat.i; beat = null; stage.endRite(); commit(i); }
  }

  // ---- input: every pick enters the sim as data ----
  function onPick(i) {
    if (beat?.kind === 'reveal') early = now();
    if (beat || view() !== 'card' || !settled()) return;
    const o = s.pending.options[i];
    picked = o.label === 'Continue' || !o.label ? 'Continue' : o.label;
    root.querySelectorAll('.option').forEach((b) => { b.disabled = true; b.classList.toggle('chosen', Number(b.dataset.i) === i); });
    beat = { kind: 'chosen', start: now(), i };
    if (!dur(B.chosenHold)) tick();
  }
  // Learning something is the moment the era is about: it gets a scene of its own before it lands. A tap ends it.
  function startRite(i) {
    const c = s.pending, o = c.options[i];
    if (stage && dur(1) && data.real && c.type === 'stepsdown') return farewell(s.people.find((x) => x.id === o.fighter), o, i);
    if (!stage || !dur(1) || !(o.kind === 'unlock' || o.learns || (c.type === 'drillpick' && o.kind !== 'back') || ['seasoned', 'mastery'].includes(c.type)) || !data.real) return false;
    const p = s.people.find((x) => x.id === c.subject);
    if (c.type === 'drillpick') { const to = o.kind === 'stat' ? afterPick(data, s, c, o).p : null, AB = data.combat.abilities, w = fighterStats(data, p, s);
      const el = stage.rite(data.content, p, { rate: rateMove(data, s, c, o), who: o.kind === 'stat' ? `${p.name} trains` : o.kind === 'master' ? `${p.name} masters` : `${p.name} learns a ${o.type}${o.forgets ? `, and forgets ${AB[o.forgets].name}` : ''}`, what: o.label, does: to ? `${o.label} ${statGrade(data, p, o.stat)} → ${statGrade(data, to, o.stat)}` : o.kind === 'master' ? (AB[o.action].type === 'reaction' ? 'Fires far more often now' : actionText(data, o.action, { ...w, honed: [...(p.honed ?? []), o.action] })) : actionText(data, o.action, w) });
      beat = { kind: 'rite', start: now(), i }; el.addEventListener('click', () => { if (beat?.kind === 'rite' && now() - beat.start > 0.4) beat.start = -1e6; }); battle?.cue('learn'); return true; }
    const el = stage.rite(data.content, p, { rate: rateMove(data, s, c, o), who: o.learns ? `${p.name} becomes a` : o.kind === 'unlock' ? `${p.name} learns a ${o.type}` : c.type === 'mastery' ? `${p.name} masters` : data.grid && ['rank', 'training'].includes(o.kind) ? `${p.name} grows stronger` : `${p.name} gains a trait`, what: o.label, does: o.learns ? `Starts with ${o.learns.map((k) => data.combat.abilities[k].name).join(', ')}` : o.kind === 'unlock' ? actionText(data, o.action, fighterStats(data, p, s)) : o.text });
    beat = { kind: 'rite', start: now(), i };
    el.addEventListener('click', () => { if (beat?.kind === 'rite' && now() - beat.start > 0.4) beat.start = -1e6; });
    battle?.cue('learn');
    return true;
  }
  function farewell(p, o, i) {
    const d = p.deeds, n = (k, one, many) => (k ? `${k} ${k === 1 ? one : many}` : '');
    const el = stage.rite(data.content, p, { who: `${p.name} steps down`, what: 'Farewell', does: `${[n(d.battles, 'battle', 'battles'), n(d.kills, 'kill', 'kills'), n(d.saves, 'life saved', 'lives saved')].filter(Boolean).join(', ') || 'Never fought'}. ${o.text.includes('leaves') ? 'They leave the roster.' : `A mentor now: a child who takes their class hits ${data.grid ? '' : 'and heals '}${Math.round(data.real.rankPower * 100)}% harder${data.grid ? '' : ' with its actions'}.`}` });
    beat = { kind: 'rite', start: now(), i };
    el.addEventListener('click', () => { if (beat?.kind === 'rite' && now() - beat.start > 0.4) beat.start = -1e6; });
    battle?.cue('stepsdown'); return true;
  }
  // A wedding is a scene of its own, in place of its card (Brian: "Lets add some ceremony to the wedding moment"). It waits for a tap (or a good
  // while) and says what the marriage gives them.
  function wed() {
    const [a, b] = [s.pending.subject, s.pending.subject2].map((id) => s.people.find((p) => p.id === id)), H = data.content.HOUSES, both = [a, b].every((p) => p.role === 'fighter');
    const kids = s.people.filter((p) => p.parents.includes(a.id) && p.parents.includes(b.id) && p.role !== 'dead').map((p) => p.name).join(', ').replace(/, ([^,]*)$/, ' and $1');
    const V = data.combat.bonds.vow, give = (t, x) => `<div><b>${t}</b><span>${x}</span></div>`;
    const el = stage.wedding(data.content, a, b, { lead: a.house === b.house ? `A wedding in ${H[a.house].name}` : `${H[a.house].name} and ${H[b.house].name}`, line: `Married in year ${s.year}${kids ? `, with ${kids} beside them` : ''}`,
      gives: both ? give('Side by side', `In the same squad, both hit ${Math.round(data.pairing.marriedTogether * 100)}% harder`) + (data.grid ? '' : give(V.name, `${V.text}. It always fires, once a round`)) : '' });
    beat = { kind: 'wed', start: now() }; battle?.cue('wedding');
    el.addEventListener('click', () => { if (beat?.kind === 'wed' && now() - beat.start > 1.2) beat.start = -1e6; });
  }
  function commit(i) {
    const had = data.real ? new Set(s.people.map((p) => p.id)) : null;
    choose(data, s, i); keep();
    const baby = had && stage && (dur(1) || data.real) ? s.people.find((p) => !had.has(p.id) && p.parents.length && p.age === 0) : null;
    if (!baby) return show();
    // A birth introduces the child, and what they were born with, before the year goes on. It waits for a tap (or a good while).
    const signs = signsOf(data, baby), top = signs.length > 1 ? 'double' : ['epic', 'rare'].find((r) => signs.some((g) => g.rare === r)) ?? '';
    const el = stage.rite(data.content, baby, { high: top === 'double' && signs.some((g) => g.rare === 'epic') ? 'epic double' : top, extra: `<div class="born-signs">${top === 'double' ? '<div class="born-two">Two signatures</div>' : ''}${signHtml(data, baby)}</div><div class="born-go">Tap to go on</div>`, who: 'A child is born', what: baby.name, does: `${data.content.HOUSES[baby.house].name}. Child of ${baby.parents.map((id) => s.people.find((x) => x.id === id).name).join(' and ')}` });
    beat = { kind: 'born', start: now() }; battle?.cue('born'); if (top) battle?.cue(top === 'rare' ? 'rare' : 'epic');
    el.addEventListener('click', () => { if (beat?.kind === 'born' && now() - beat.start > 0.4) beat.start = -1e6; });
  }
  function onToggle(id) {
    if (!settled()) return;
    if (sel.includes(id)) sel = sel.filter((x) => x !== id);
    else if (sel.length < s.pending.size) sel = [...sel, id];
    renderLineup(root, { data, s, q: s.pending, sel, onToggle, onGo });
  }
  // Not a motion: kept under reduced motion too. A run of clicks that began on the last screen (or in its scene) never picks on this one.
  // Someone who simply clicks fast is never kept waiting longer than burstMax.
  let early = -9, dealt = -9;
  const settled = () => {
    const ready = Math.max(shownAt, dealt) + B.inputHold, t = now();
    const ok = t >= ready && (!B.burst || t - early >= B.burst || t - ready >= B.burstMax);
    if (!ok) early = t;
    return ok;
  };
  function onGo(ids) {
    if (!settled()) return;
    const year = s.year;
    const before = Object.fromEntries(ids.map((id) => [id, [...s.people.find((p) => p.id === id).pendingDeeds, ...s.people.find((p) => p.id === id).traits]]));
    choose(data, s, ids);
    picked = `lineup ${ids.length}`;
    const earned = {};
    for (const id of ids) {
      const p = s.people.find((x) => x.id === id);
      earned[id] = [...new Set([...p.pendingDeeds, ...p.traits])].filter((t) => !before[id].includes(t));
    }
    sel = [];
    report = { rep: s.lastBattle, year, earned };
    show();
  }
  // Eight-year era: work the fight out, watch it, and only then tell the sim, so nothing on a character card gives the result away.
  function onFight(plan) {
    if ((!data.grid && !settled()) || fighting) return;
    fightNow(plan);
    keep();
  }
  function fightNow(plan) {
    if (data.grid) { fighting = { plan }; battle.fight({ data, s, plan, onOrder: keep, onDone: () => { battle.close(); afterFight(); } }); return; } // played, not watched: every order is added to the plan
    const rep = realBattle(data, s, plan), faces = Object.fromEntries(plan.map((u) => [u.id, `${import.meta.env?.BASE_URL ?? '/'}portraits/${portraitFile(data.content, s.people.find((p) => p.id === u.id))}.webp`]));
    fighting = { plan, rep };
    battle.open(rep, { name: s.foes.name, year: s.year, faceOf: (u) => faces[u.ref] ?? null, stronger: plan.map((u) => u.id).filter((id) => s.people.find((p) => p.id === id).mastery === 'signature'), onDone: afterFight });
  }
  function afterFight() {
    const { plan } = fighting, year = s.year, news = {}, newTraits = {}, had = {};
    for (const u of plan) { const p = s.people.find((x) => x.id === u.id); news[u.id] = [...(p.fresh ?? [])]; newTraits[u.id] = [...(p.freshTraits ?? [])]; had[u.id] = [...p.traits]; }
    fighting = null;
    choose(data, s, plan, { hold: true }); // the year moves on when they leave the page
    picked = `a squad of ${plan.length}`;
    const earned = {};
    for (const f of s.lastBattle.fighters) earned[f.id] = [...(f.earned ?? []), ...s.people.find((x) => x.id === f.id).traits.filter((t) => t === 'scarred' && !had[f.id].includes(t))];
    setup = null;
    report = { rep: s.lastBattle, year, earned, news, newTraits, held: true };
    show();
  }
  function onContinue() {
    if (!settled()) return;
    if (report?.held) advance(data, s);
    report = null;
    show();
  }

  // ---- for the check: the sensible bot's next step, as buttons to press ----
  function bot() {
    const v = view();
    if (v === 'fight') { const b = battle.state(); return b.summary ? { view: v, clicks: ['#fs-continue'] } : b.watch && !b.watch.finished ? { view: v, clicks: ['#fs-skip'] } : { view: v, wait: 200 }; }
    if (sheet.isOpen()) return { view: v, clicks: ['#sheet-close'] }; // a card left open: close it first
    const held = now() - Math.max(shownAt, dealt);
    if (held < B.inputHold) return { wait: Math.ceil((B.inputHold - held) * 1000) + 20, view: v };
    if (beat) return { wait: Math.ceil(((beat.kind === 'reveal' ? revealLength() : beat.kind === 'rite' ? B.rite : beat.kind === 'born' ? B.born : beat.kind === 'wed' ? B.wed : B.chosenHold) - (now() - beat.start)) * 1000) + 20, view: v };
    if (v === 'report') return { view: v, clicks: ['#continue'] };
    if (v === 'eraend') return { view: v, pick: 0, clicks: ['#again'] };
    if (v === 'over' || v === 'none') return { view: v, clicks: [] };
    const q = s.pending;
    if (!botCache.has(q)) botCache.set(q, sensibleBot(data, s));
    const pick = botCache.get(q);
    if (v === 'lineup' && data.real) return { view: v, pick, plan: true, clicks: ['#to-battle'] };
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
      lineup: view() === 'lineup' && data.real ? { available: s.pending.available, picked: setup.plan.map((u) => u.id), plan: setup.plan, notes: setup.notes, sel: setup.sel } : view() === 'lineup' ? { available: c.available, picked: [...sel] } : null,
      report: report ? { year: report.year, now: s.year, win: report.rep.win } : null,
      picked,
      sheet: sheet.info(),
    };
  }

  // for the check: put a whole plan on the setup screen at once
  function setPlan(plan) { if (setup && view() === 'lineup') { if (plan.some((u) => u.gear)) handOut(s, plan); setup.plan = structuredClone(plan); for (const u of setup.plan) delete u.gear; setup.sel = { team: 'mine', id: plan[0].id }; drawSetup(); } }

  return { setPlan, stop, start, tick, bot, info, sheet, get era() { return s; }, get begun() { return !!s && !s.over && Object.keys(s.metrics.picks).length > 0; }, show };
}

// Choices that sit below the edge of the screen: a small pill says how many, and a tap brings them up (eight-year era).
function moreBelow(root) {
  const pill = document.createElement('button'), list = [...root.querySelectorAll('.option')]; pill.type = 'button'; pill.className = 'more-below'; root.append(pill);
  const paint = () => { if (!pill.isConnected) { for (const e of ['scroll', 'resize']) window.removeEventListener(e, paint); return; }
    const n = list.filter((o) => o.getBoundingClientRect().top > innerHeight - 30).length; pill.hidden = !n; pill.textContent = n === 1 ? '1 more choice below' : `${n} more choices below`; };
  pill.addEventListener('click', (e) => { e.stopPropagation(); list.at(-1).scrollIntoView({ block: 'end', behavior: 'smooth' }); });
  for (const e of ['scroll', 'resize']) window.addEventListener(e, paint, { passive: true });
  paint();
}
