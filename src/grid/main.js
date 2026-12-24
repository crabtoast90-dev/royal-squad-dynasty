// The grid fight on its own (grid.html): the four missions with plain fighters, and the three first boards. ?test: the clock moves only by __grid.advance(ms). ?board=gate|night|brute|camps|captain|
// rescue|boss opens one at once, &side=wall|pack|... against that enemy. ?seed=N. ?tune=path:value tries numbers by name.
import { createFeedback } from '../feedback.js';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import { loadArt, face as sprite } from '../fight/art.js';
import { sound } from '../fight/sound.js';
import { applyTune } from '../tune.js';
import { GRID, mission } from './data.js';
import { fighter, readBoard, missionFight, lineUp } from './sim.js';
import { SQUAD, FRONT } from './measure.js';
import { createGridFight } from './play.js';
import { planner } from './bots.js';

const params = new URLSearchParams(location.search), TEST = params.has('test'), $ = (id) => document.getElementById(id), G = applyTune(GRID, params.get('tune'));
const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const game = createGridFight({ root: $('fight'), G });
let board = null, seed = Number(params.get('seed')) || (TEST ? 1 : 1 + Math.floor(Math.random() * 99999)), began = 0, time = 0, result = null, paused = false;

const LEVEL = 3, SIDES = Object.keys(G.sides); // everyone on this page, theirs and yours, starts at this level in a mission
export const START = [[1, 2], [1, 3], [1, 4], [1, 5]];
// a mission: another enemy and the other map each time
function startMission(id) { const n = seed, b = mission(G, id, params.get('side') ?? SIDES[n % SIDES.length], n, n % 4 > 1); b.again = id; start(b); }
const open = (id) => { const b = G.boards.find((x) => x.id === id); return b ? start(b) : startMission(G.missions[id] ? id : 'camps'); };
function start(b) {
  board = b; $('menu').hidden = $('end').hidden = true; began = time; result = null;
  if (b.mission) { const spots = lineUp(readBoard(G, b).starts, SQUAD.slice(0, b.bring).map((c) => FRONT.includes(c))); game.open({ ...missionFight(G, b, LEVEL), seed, mine: SQUAD.map((c, i) => fighter(G, c, { lv: LEVEL, spot: i < b.bring ? spots[i] : null })), name: b.title, onLeave: menu, onDone: finish }); return; }
  const order = [...b.squad, ...Object.keys(G.classes).filter((c) => !b.squad.includes(c))];
  game.open({ board: b, seed, mine: order.map((c, i) => fighter(G, c, { spot: START[i] ?? null })), onLeave: menu, onDone: finish });
}
function finish(r) {
  result = r; const f = r.fight, mins = (time - began) / 60000, won = r.won, S = r.stats, share = S.dealt ? Math.round((100 * (S.side + S.behind)) / Math.max(1, S.orders)) : 0;
  $('end').innerHTML = `<h1 class="${won ? 'won' : 'lost'}">${won ? 'Won' : 'Lost'}</h1><p>${esc(board.title && board.title !== board.name ? `${board.title}: ${board.name}` : board.name)}, ${Math.min(f.turn, G.rules.turnLimit)} turns, ${mins < 1 ? 'under a minute' : `${Math.round(mins)} minute${Math.round(mins) === 1 ? '' : 's'}`}. ${S.side + S.behind} of your hits came from the side or behind${S.dealt ? ` and did ${Math.round(S.bonus)} extra damage` : ''}.</p>
    <ul class="g-end">${f.units.filter((u) => !u.side).map((u) => { const d = S.deeds[u.id] ?? {}; return `<li><img src="cutins/${u.cls}-blue.webp" alt=""><b>${esc(u.label)}</b><span>${d.dealt ?? 0} damage${d.healed ? `, ${d.healed} healed` : ''}${d.downs ? `, beat ${d.downs}` : ''}, level ${u.lv}${u.alive ? '' : ' · went down'}</span></li>`; }).join('')}</ul>
    <div class="g-row"><button class="btn primary" type="button" data-k="again">${won ? 'Play it again' : 'Try again'}</button><button class="btn" type="button" data-k="menu">Choose a board</button></div>`;
  $('end').hidden = false; $('end').querySelector('[data-k=again]').onclick = () => { seed++; if (board.again) startMission(board.again); else start(board); }; $('end').querySelector('[data-k=menu]').onclick = menu;
}
function menu() { game.close(); $('end').hidden = true; $('menu').hidden = false; board = null; sound.music('menu'); }

function drawMenu() {
  $('missions').innerHTML = Object.entries(G.missions).map(([id, m]) => `<button class="g-pick" type="button" data-m="${id}"><img src="field/${{ camps: 'hunt', captain: 'bg-ground', rescue: 'night', boss: 'boss' }[id]}.webp" alt=""><b>${esc(m.name)}</b><span>${esc(mission(G, id, 'wall').goal)}</span><small>${m.bring} fighters</small></button>`).join('');
  $('boards').innerHTML = G.boards.map((b, i) => `<button class="g-pick" type="button" data-b="${b.id}"><img src="field/${b.field}.webp" alt=""><b>${i + 1}. ${esc(b.name)}</b><span>${esc(b.hint)}</span><span class="g-foes">${readBoard(G, b).foes.map((e) => `<img src="${sprite(G.foes[e.kind].cls, 1, 92)}" alt="${esc(G.foes[e.kind].name)}">`).join('')}</span></button>`).join('');
  document.querySelectorAll('.g-pick').forEach((e) => { e.onclick = () => open(e.dataset.b ?? e.dataset.m); });
}
await Promise.all([loadArt(), document.fonts.load('800 40px "Barlow Condensed"'), document.fonts.load('400 16px Barlow')]);
$('loading').remove(); drawMenu(); sound.music('menu');
const say = () => { const s = game.state(); return s ? `${board?.name}, turn ${s.turn}, seed ${seed}. ${JSON.stringify(game.fight.units.map((u) => [u.label, u.x, u.y, u.hp]))}` : 'On the menu'; };
createFeedback({ canvas: game.board ? document.querySelector('.g-board') : null, params, commit: __BUILD_COMMIT__, game: document.title, enabled: !TEST || params.has('feedbacktest'), getFeedbackState: () => ({ gameTime: `${Math.round(time / 1000)} s`, summary: say() }), pause: () => { paused = true; return () => { paused = false; }; }, beforeCapture: () => game.tick(0) });
const step = (ms) => { time += ms; game.tick(ms); };
let last = performance.now();
const loop = (t) => { const dt = Math.min(50, t - last); last = t; if (!paused && !document.hidden) step(dt); requestAnimationFrame(loop); };
if (!TEST) requestAnimationFrame(loop);
window.__grid = { G, state: () => game.state() ?? { menu: !$('menu').hidden }, fight: () => game.fight, busy: () => game.busy, game, advance(ms) { for (let i = 0; i < ms; i += 16) step(16); }, at: (x, y) => { game.reveal(x, y); return game.board.pageXY(x, y); }, bot: () => planner(G, game.fight), result: () => result && { won: result.won, stats: result.stats }, start: open, board: () => board, log: () => game.board.log, ready: true };
if (params.get('board')) open(params.get('board'));
