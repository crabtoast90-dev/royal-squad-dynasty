// The castle campaign with 3D fights (castle-3d.html), a copy of castle.html's page whose fights are src/fight3d: the calendar's clock, taps turned into orders, the fight when a squad arrives, saving.
//   ?test: the clock moves only by __castle3d.advance(ms). ?seed=N. ?tune=path:value (castle numbers, by name). ?savetest: save under ?test.
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '../vesper/theme.css';
import '../fight/theme.css';
import '../castle/theme.css';
import '../castle/castle.css';
import './extra.css';
import { applyTune } from '../tune.js';
import { pack, unpack } from '../save.js';
import { createFeedback } from '../feedback.js';
import { loadArt } from '../fight/art.js';
import { sound } from '../fight/sound.js';
import { portraitFile } from '../view/portrait.js';
import { createFight3d } from '../fight3d/play.js';
import { CASTLE } from './data.js';
import * as S from './sim.js';
import { tryFinish } from './try.js';
import { createView, SPOTS } from './view.js';
import { morph } from '../castle/morph.js';
import { art, air, heard } from '../castle/scene.js';

const params = new URLSearchParams(location.search), TEST = params.has('test'), TRY = ['finish', 'drawn'].includes(params.get('try')), DRAWN = params.get('try') === 'drawn' ? { ...(await import('../drawn/art.js')), ...(await import('../drawn/setup.js')), ...(await import('../drawn/start.js')) } : null, SAVES = !TRY && (params.has('savetest') || (!TEST && !params.has('seed') && !params.has('tune'))), KEY = 'royal-squad-castle-3d', $ = (id) => document.getElementById(id);
const D = S.campaignData(applyTune(CASTLE, params.get('tune'))), app = $('app'), over = $('over'), BASE = import.meta.env.BASE_URL, calm = matchMedia('(prefers-reduced-motion: reduce)');
let s = null, saved = null, seed = Number(params.get('seed')) || (TEST ? 1 : 1 + Math.floor(Math.random() * 99999)), rep = null, held = 0, blocked = false, fightOn = false;
const ui = { at: null, m: null, pick: false, squad: [], who: null, piece: null, gift: null, bed: null, notes: [], trained: [], field: null, help: false, lesson: false, tips: { off: true, seen: {} }, play: 0, speed: 1, gate: [], lord: [], wall: 'gate', walls: false, sure: false, saved: null, get muted() { return sound.muted; }, art };
// what the player has been told already: kept for the browser, not the campaign. Off in tests unless ?tips
const TIPKEY = 'royal-squad-castle-3d-tips', keepTips = !TEST; ui.tips = { off: TEST && !params.has('tips'), seen: {} }; if (keepTips) try { const t = JSON.parse(localStorage.getItem(TIPKEY)); if (t?.seen) ui.tips = { off: !!t.off, seen: { ...t.seen } }; } catch { /* start afresh */ }
const saveTips = () => { if (keepTips) try { localStorage.setItem(TIPKEY, JSON.stringify(ui.tips)); } catch { /* not worth stopping for */ } }, see = (k) => { ui.tips.seen[k] = 1; saveTips(); };
const view = createView({ D, get: () => s });
const load = () => { if (!SAVES) return null; try { const t = localStorage.getItem(KEY), g = t && unpack(t); return S.upgrade(g ?? {}).shape === 3 && g.people?.length && !g.over ? g : null; } catch { return null; } };
const save = () => { if (SAVES && s) try { if (s.over) localStorage.removeItem(KEY); else localStorage.setItem(KEY, pack(s)); } catch (e) { console.warn(`not saved: ${e.message}`); } };
const tally = () => (s.tally ??= { choices: 0, by: {}, visits: {}, dealt: 0, stops: 0, ms: 0, wait: 0, run: 0, idle: 0 });
const chose = (k) => { const t = tally(); t.choices++; t.by[k] = (t.by[k] ?? 0) + 1; };

// ---------------------------------------------------------------- drawing
let shell = false;
function render() {
  if (!s) { morph(app, view.start(ui)); shell = false; over.hidden = true; return; }
  if (!shell) { app.innerHTML = '<div id="top"></div><div id="view"></div><nav id="rail"></nav><div id="note" aria-live="polite"></div>'; shell = true; }
  morph($('top'), view.top(s, ui)); morph($('view'), ui.at ? view.room(s, ui) : view.home(s, ui)); morph($('rail'), view.rail(s, ui)); morph($('note'), fightOn || rep || s.over || ui.trained.length ? '' : view.notice(s, ui));
  const page = fightOn ? '' : ui.help ? view.help() : ui.lesson && s.fight ? view.lesson(s, ui) : rep ? view.report(s, rep) : s.over ? view.end(s, ui) : ui.walls && s.final?.stage === 'choose' ? view.walls(s, ui) : ui.trained.length ? view.trained(s, ui) : ''; over.hidden = !page; morph(over, page);
}
// moving into a place and out again: the painting swells toward it, then its own scene settles
function travel(f) {
  const from = ui.at; if (from === f) return; Object.assign(ui, { at: f, pick: false, field: null, squad: [], piece: null, gift: null, bed: null }); ui.play = 0; if (f) ui.notes = []; if (f) tally().visits[f] = (tally().visits[f] ?? 0) + 1;
  sound.cue(f ? 'card' : 'tap'); air.room(f); render(); if (calm.matches) return;
  const el = $('view'), at = SPOTS[f ?? from]; el.style.transformOrigin = `${at.x}% ${at.y}%`; el.animate(f ? [{ transform: from ? 'scale(1.03)' : 'scale(0.55)', opacity: 0 }, { transform: 'none', opacity: 1 }] : [{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: from && f ? 200 : 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
}

// ---------------------------------------------------------------- the calendar
function setPlay(x) { if (!s || s.over || s.fight || s.final || rep || ui.trained.length || ui.help) x = 0; if (x && ui.at) travel(null); ui.play = x; if (x) { ui.speed = x; ui.notes = []; } }
// time stands still unless Play was pressed (Brian, 2026-12-24: "as in XCOM")
function day() {
  const idle = !S.todo(D, s).some((t) => t.k !== 'give'), ev = S.tick(D, s), stop = ev.filter((e) => e.stop); tally().run++; if (idle) tally().idle++;
  for (const e of ev) { const c = { mission: 'march', arrived: 'march', trained: 'learn', forged: 'place', healed: 'born', home: 'born', built: 'learn', missed: 'parted', march: 'fallen', warlord: 'march', expiring: 'first' }[e.t]; if (c && e.stop) { sound.cue(c); break; } }
  if (stop.length) { ui.play = 0; held = 0; ui.trained = stop.filter((e) => e.t === 'trained'); ui.notes = stop.filter((e) => e.t !== 'trained'); tally().stops++; } if (s.day % 5 === 0 || stop.length) save(); render();
}
function step(ms) {
  if (fightOn) game.tick(ms); if (!s || blocked) return; if (!s.over) tally().ms += ms;
  if (!ui.play || fightOn || rep) return; held += ms; const T = tally(); if (!S.todo(D, s).some((t) => t.k !== 'give')) T.wait += ms; while (ui.play && held >= D.castle.ui.day[ui.play]) { held -= D.castle.ui.day[ui.play]; day(); }
}

// ---------------------------------------------------------------- the fight
const game = createFight3d({ root: $('fight'), test: TEST, low: params.get('q') === 'low' || (matchMedia('(pointer: coarse)').matches && innerWidth < 1000), close: !params.has('noclose'), debug: params.has('debug'), art: DRAWN?.ART, houseOf: (u) => D.content.HOUSES[S.byId(s, u.ref)?.house]?.color ?? '#8a7a5a', sexOf: (u) => S.byId(s, u.ref)?.sex, faceOf: (u) => (u.ref && S.byId(s, u.ref) ? `${BASE}portraits/${portraitFile(D.content, S.byId(s, u.ref))}.webp` : null) });
function openFight() {
  const F = S.fightSetup(D, s), f = s.fight; if (!F) return; fightOn = true; document.body.classList.add('fighting'); air.room('fight');
  if (!f.plan) { f.plan = S.spots(D, s, F.ids, F); f.orders = []; save(); } // everybody has a place already, the front line in front
  const go = () => ({ setup: { ...F, mine: f.plan.map((u) => ({ ...S.squadUnit(D, s, u.id, F.ids), x: u.spot[0], y: u.spot[1] })) }, title: F.title, resume: f.orders, onOrder(o) { f.orders.push(o); save(); }, onLeave: closeFight, onDone: finish });
  render(); try { game.open(go()); } catch (e) { console.warn(`this fight starts over: ${e.message}`); f.plan = S.spots(D, s, F.ids, F); f.orders = []; save(); game.open(go()); toast('The game was updated since you left, so this fight starts over.'); }
}
function closeFight() { fightOn = false; document.body.classList.remove('fighting'); game.close(); sound.music('menu'); air.room(ui.at); render(); }
function finish() {
  if (!fightOn || !s.fight?.plan || !game.over) return; const mine = game.over; window.__castle3d.last = { orders: [...s.fight.orders], plan: s.fight.plan, digest: game.digest() }; rep = S.settle(D, s, s.fight.plan, s.fight.orders); if (rep.won !== (mine === 'won')) console.error('the fight came out differently when played again');
  fightOn = false; document.body.classList.remove('fighting'); game.close(); air.room(ui.at); ui.notes = []; tally().dealt++; save(); render();
}

// ---------------------------------------------------------------- taps
const does = (o, k = o.do) => { const no = S.order(D, s, o); if (no) { sound.cue('parted'); toast(no); return false; } chose(k); save(); return true; };
let told = 0; function toast(t) { let e = $('toast'); if (!e) { e = document.createElement('div'); e.id = 'toast'; e.setAttribute('role', 'status'); document.body.append(e); } e.textContent = t; e.hidden = false; clearTimeout(told); told = setTimeout(() => { e.hidden = true; }, 2600); }
const ACT = {
  pause: () => setPlay(0), play: (d) => setPlay(+d.x || 1), mute: () => { sound.mute(!sound.muted); air.mute(sound.muted); },
  leave() { ui.play = 0; save(); s = null; rep = null; ui.saved = load(); ui.sure = false; Object.assign(ui, { at: null, notes: [], walls: false }); air.room(null); },
  resume: () => begin(load()), new() { if (ui.saved && !ui.sure) { ui.sure = true; return; } seed = params.has('seed') || TEST ? seed : 1 + Math.floor(Math.random() * 99999); begin(S.newCampaign(D, seed)); }, again() { seed++; begin(S.newCampaign(D, seed)); },
  go(d) { ui.trained = []; if (d.to === 'fight') return ACT.fight(); if (d.to === 'final' && s.final) return ACT.walls(); travel(d.to); if (d.m) ui.m = +d.m; }, home: () => travel(null),
  who: (d) => { ui.who = ui.who === d.id && ui.at !== 'hall' ? null : d.id; const p = S.byId(s, d.id); if (p.due && ui.at === 'hall') S.honourOf(D, s, p); sound.cue('hover'); requestAnimationFrame(() => { for (const e of $('view').querySelectorAll('.right')) e.scrollTop = 0; }); }, mission: (d) => { ui.m = +d.m; sound.cue('hover'); }, pick: (d) => { ui.m = +d.m; ui.pick = true; ui.field = null; ui.squad = []; ui.piece = ui.gift = null; sound.cue('tap'); }, unchoose: () => { ui.pick = false; ui.field = null; ui.squad = []; },
  onward(d) { const q = s.squads.find((x) => x.n === +d.q); rep = null; if (ui.at !== 'table') travel('table'); Object.assign(ui, { m: +d.m, pick: true, field: q.n, squad: S.able(D, s, q), piece: null, gift: null }); sound.cue('tap'); }, goon(d) { if (does({ do: 'onward', q: +d.q, m: +d.m, ids: ui.squad })) { Object.assign(ui, { pick: false, field: null, squad: [], notes: [] }); sound.cue('march'); } },
  help() { ui.play = 0; ui.help = true; sound.cue('tap'); }, nohelp: () => { ui.help = false; }, seen: (d) => see(d.k), notips() { ui.tips.off = true; saveTips(); toast('Tips are off. The ? at the top explains everything.'); }, yestips() { ui.tips = { off: false, seen: {} }; saveTips(); ui.help = false; }, learned(d) { see('fight'); see(`kind-${d.k}`); ui.lesson = false; openFight(); },
  add: (d) => { if (ui.squad.length < D.castle.squad.max) { ui.squad.push(d.id); sound.cue('place'); } else toast('Four at most. Tap one of them to take them out.'); }, unpick: (d) => { ui.squad = ui.squad.filter((x) => x !== d.id); if (ui.gift === d.id) ui.gift = null; sound.cue('tap'); },
  send(d) { if (does({ do: 'send', m: +d.m, ids: ui.squad })) { ui.pick = false; ui.squad = []; ui.notes = []; sound.cue('march'); } },
  train(d) { if (does({ do: 'train', id: d.id, drill: d.drill })) { ui.who = null; sound.cue('place'); } }, calloff: (d) => does({ do: 'calloff', id: d.id }), forge: (d) => { if (does({ do: 'forge', piece: d.piece })) sound.cue('place'); }, build: (d) => { if (does({ do: 'build', at: d.at })) sound.cue('place'); },
  piece: (d) => { ui.piece = d.n === '' || ui.piece === +d.n ? null : +d.n; ui.gift = null; ui.who = null; sound.cue('tap'); }, gift: (d) => { ui.gift = d.id; sound.cue('tap'); }, nogift: () => { ui.gift = null; }, gearof: (d) => { ui.who = ui.who === d.id ? null : d.id; }, giveto: (d) => { if (does({ do: 'give', n: ui.piece, id: d.id })) { ui.piece = ui.gift = null; sound.cue('pick'); } },
  closetrained() { ui.trained = []; sound.cue('tap'); if (!ui.notes.length && !s.fight && !s.final) setPlay(ui.speed); }, trainnext(d) { if (does({ do: 'train', id: d.id, drill: d.drill })) sound.cue('place'); },
  wantbed(d) { if (s.beds.length < S.beds(D, s)) does({ do: 'bed', id: d.id }); else ui.bed = ui.bed === d.id ? null : d.id; }, swapbed(d) { if (does({ do: 'bed', id: ui.bed, out: d.id })) ui.bed = null; },
  honour(d) { if (does({ do: 'honour', id: d.id, i: +d.i })) sound.cue('learn'); }, fight() { const m = s.fight?.kind === 'mission' && !s.fight.plan && s.missions.find((x) => x.n === s.fight.m); if (m && !ui.tips.off && !(ui.tips.seen.fight && ui.tips.seen[`kind-${m.job}`])) ui.lesson = true; else openFight(); }, walls: () => { ui.walls = true; ui.play = 0; },
  wall: (d) => { ui.wall = d.k; }, toWall(d) { const l = ui[ui.wall]; if (l.length < D.castle.squad.max) { l.push(d.id); sound.cue('place'); if (l.length === D.castle.squad.max && ui.wall === 'gate' && ui.lord.length < D.castle.squad.max) ui.wall = 'lord'; } else toast('Four in each place at most.'); }, unwall(d) { for (const k of ['gate', 'lord']) if (ui[k].includes(d.id)) { ui[k] = ui[k].filter((x) => x !== d.id); ui.wall = k; if (ui.gift === d.id) ui.gift = null; } },
  defend() { if (does({ do: 'defend', gate: ui.gate, lord: ui.lord })) { ui.walls = false; openFight(); } }, closerep() { const k = rep.kind; rep = null; sound.cue('tap'); if (s.fight && k !== 'mission') openFight(); else if (s.over) save(); },
};
document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-act]'); if (!b || fightOn || b.disabled || b.getAttribute('aria-disabled') === 'true') return; ACT[b.dataset.act]?.({ ...b.dataset }); if (b.dataset.act !== 'new') ui.sure = false; render(); });
addEventListener('keydown', (e) => {
  if (ui.help && s && e.key === 'Escape') { ui.help = false; render(); return; }
  if (!s || fightOn || rep || ui.help || ui.lesson || s.over || ui.trained.length || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || document.querySelector('#fb-window:not([hidden])')) return; const k = e.key.toLowerCase(), f = ['table', 'barracks', 'smith', 'infirmary', 'hall'][+k - 1];
  if (k === ' ') { e.preventDefault(); if (!e.repeat) { document.activeElement?.blur?.(); setPlay(ui.play ? 0 : ui.speed); } } else if (f && !ui.walls) travel(f); else if (k === 'escape') { if (ui.walls) ui.walls = false; else if (ui.pick) ACT.unchoose(); else if (ui.at) travel(null); } else return; render();
});
function begin(c) { s = c; rep = null; held = 0; Object.assign(ui, { at: null, m: null, pick: false, squad: [], who: null, piece: null, gift: null, bed: null, notes: [], trained: [], field: null, help: false, lesson: false, play: 0, gate: [], lord: [], wall: 'gate', walls: false }); tally(); save(); air.room(null); }
addEventListener('pagehide', save);
// castle-3d.html?try=finish: straight into a fight with a level 4 Rogue, again and again, each time as somebody else. Nothing is saved, and a campaign in progress is not touched
let tries = Number(params.get('n')) || 0; function openTry() { const t = tryFinish(D, tries++); s = t.s; fightOn = true; document.body.classList.add('fighting'); air.room('fight'); const again = () => setTimeout(() => { fightOn = false; game.close(); openTry(); }, 60); const F = `${BASE}fight3d/`; game.open({ setup: t.setup, title: 'Try the Finish', first: [`${F}eyes/${t.face}.webp`, ...['ground', `rogue-${t.sex}`, 'wick', 'toller', `poster-${t.sex}`].map((n) => `${F}finale/${n}.webp`)], onOrder() {}, onLeave() { location.href = location.pathname; }, onDone: again }); t.ready(game.fight); }
// castle-3d.html?try=drawn: the same fight as drawings (src/drawn/). &fight=lord&cast=rogue,mage,priest,hunter starts at once, &n=1 the board the other way round
function openDrawn(last, said) {
  const go = (w) => { const t = DRAWN.setup(D, w.which, w.cast, tries++); s = t.s; fightOn = true; document.body.classList.add('fighting'); $('fight').classList.add('inked'); air.room('fight'); const F = `${BASE}fight3d/`, out = (h) => { game.close(); fightOn = false; document.body.classList.remove('fighting'); openDrawn(w, h); };
    game.open({ setup: t.setup, title: DRAWN.FIGHTS[w.which].name, first: [['rogue', 'storm-f1', 'f'], ['film', 'storm-f1', 'f'], ['rogue2', 'pharos-13', 'm']].filter(([c]) => w.cast.includes(c)).flatMap(([, e, x]) => [`${F}eyes/${e}.webp`, ...['ground', `rogue-${x}`, 'wick', 'toller', `poster-${x}`].map((n) => `${F}finale/${n}.webp`)]).filter((x, i, l) => l.indexOf(x) === i), onOrder() {}, leaveWord: 'Back to the choice', onLeave: () => out(''), onDone: () => { const won = game.over === 'won'; if (!TEST) setTimeout(() => out(won ? 'You won. Pick another four, or the other fight.' : 'You lost this one. Try again, or pick another four.'), 900); } }); };
  const c = (params.get('cast') ?? '').split(',').filter((x) => DRAWN.CAST.includes(x)); if (!last && (c.length === 4 || params.has('fight'))) go({ which: DRAWN.FIGHTS[params.get('fight')] ? params.get('fight') : 'host', cast: c.length === 4 ? c : DRAWN.FIRST }); else DRAWN.choose(D, { go, last, said });
}
// pointing at somebody lights up everyone they are close to
document.addEventListener('pointerover', (e) => { if (e.pointerType === 'touch') return; const c = e.target.closest?.('.pc[data-ties]'), l = c ? c.dataset.ties.split(' ') : []; for (const x of document.querySelectorAll('.pc')) x.classList.toggle('glow', l.includes(x.dataset.id)); });

createFeedback({ canvas: null, params, commit: __BUILD_COMMIT__, game: document.title, enabled: !TEST || params.has('feedbacktest'), getFeedbackState: () => ({ gameTime: s ? `day ${s.day} of ${D.castle.calendar.days}` : '-', summary: s ? `${fightOn ? 'in a fight' : ui.at ?? 'castle'}; threat ${Math.floor(s.threat)}, gold ${s.gold}, won ${s.count.won}, lost ${s.count.lost}, missed ${s.count.missed}; seed ${s.seed}` : 'the start screen' }), pause: () => { blocked = true; return () => { blocked = false; }; }, beforeCapture: () => {} });
window.__castle3d = { D, S, ui, heard, state: () => s, game, get rep() { return rep; }, get fighting() { return fightOn; }, digest: () => s && S.digest(s), advance(ms) { for (let i = 0; i < ms; i += 16) step(16); }, render, ready: false };
ui.saved = saved = load(); if (!TRY) render(); air.start(sound.muted); sound.music('menu');
await Promise.all([TRY ? 0 : loadArt(), document.fonts.load('800 40px "Barlow Condensed"'), document.fonts.load('400 16px Barlow')]); if (new URLSearchParams(location.search).has('test')) { if (!TRY) await game.figures(); } else if (!TRY) setTimeout(() => game.figures(), 1500); if (TRY) (DRAWN ? openDrawn : openTry)(); window.__castle3d.ready = true;
if (!TEST) { let last = performance.now(); const loop = (t) => { const dt = Math.min(60, t - last); last = t; if (!document.hidden) step(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
