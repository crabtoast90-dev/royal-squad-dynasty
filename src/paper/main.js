// A battlefield made only of drawings (drawn.html). A small stand-in fight: the Rogue against three Wicks and a Toller, to see whether swapping
// drawings in a real space feels like the 3D fight. Kills use the game's own painted Finish.
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '../fight3d/finale.css';
import './drawn.css';
import { D } from './data.js';
import { Stage, U } from './stage.js';
import { FINALE as N } from '../fight3d/data.js';
import { CutIn } from '../fight3d/cutin.js';
import { words } from '../fight3d/fetch.js';
import { Finale } from '../fight3d/finale.js';

const $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search), BASE = import.meta.env.BASE_URL, small = matchMedia('(pointer: coarse)').matches, S = new Stage($('c'), small), cut = new CutIn($('f3-cut'), BASE), fin = new Finale($('f3-fin'), BASE, small), FACE = `${BASE}portraits/storm-f1.webp`;
let theirTurn = false, hero, foes, blocked, acts, busy = true, over = null, turn = 0, felled = [], fulls = 0, movie = null, stop = 0; const clocks = [], kept = {}, texts = [];
const sound = (n, v = 0.7, r = 1) => { const a = (kept[n] ??= (['warn'].includes(n) ? [1] : [1, 2]).map((i) => new Audio(`${BASE}fight3d/sound/${n}-${i}.mp3`))), x = a[Math.floor(Math.random() * a.length)]; x.currentTime = 0; x.volume = v; x.playbackRate = r * (0.95 + Math.random() * 0.1); x.play().catch(() => {}); };
const wait = (ms) => new Promise((ok) => clocks.push({ t: ms, ok })), over2 = (ms, f) => new Promise((ok) => clocks.push({ t: ms, all: ms, f, ok })), ease = (x) => 1 - (1 - x) ** 3;
const all = () => [hero, ...foes], who = (x, y) => all().find((u) => u.hp > 0 && u.x === x && u.y === y), free = (x, y) => D.board[y]?.[x] !== undefined && !blocked.has(x + ',' + y) && !who(x, y), dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)), by = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
const say = (t) => { $('say').textContent = t; }, face = (u, x, y) => { const a = x - u.x, b = y - u.y; if (a || b) u.f.dir = Math.abs(a) >= Math.abs(b) ? [Math.sign(a), 0] : [0, Math.sign(b)]; }, pose = (u, p, sq = 1.12) => { u.f.pose = p; u.f.s.sq = sq; };
const number = (u, t, c = 'var(--bone)') => { const e = document.createElement('div'); e.className = 'n'; e.textContent = t; e.style.color = c; document.body.append(e); texts.push({ e, u, t: 0 }); };

function start() {
  S.clear(); S.away(); blocked = new Set(); foes = []; over = null; turn = 0; D.board.forEach((r, y) => [...r].forEach((c, x) => { if (D.props[c]) { S.prop(D.props[c], x, y); blocked.add(x + ',' + y); } if (c === 'R') hero = { hero: true, x, y, hp: D.hero.hp, f: S.figure('rogue', x, y, [0, -1]) }; const k = { w: 'wick', T: 'toller' }[c]; if (k) foes.push({ kind: k, x, y, hp: D.foes[k].hp, f: S.figure(k, x, y, [0, 1]) }); })); $('card').className = ''; mine();
}
function reach(u, n) { const m = new Map([[u.x + ',' + u.y, null]]); let l = [[u.x, u.y]]; for (let i = 0; i < n; i++) { const q = []; for (const [x, y] of l) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = [x + a, y + b]; if (free(...k) && !m.has(k + '')) { m.set(k + '', [x, y]); q.push(k); } } l = q; } return m; }
const route = (m, x, y) => { const l = []; for (let k = [x, y]; k; k = m.get(k + '')) l.unshift(k); return l; };
function refresh() { $('who').textContent = over ? '' : theirTurn ? 'They come for you' : 'Your Rogue'; $('hp').innerHTML = 'Health' + Array.from({ length: D.hero.hp }, (_, i) => `<i class="${i < hero.hp ? 'on' : ''}"></i>`).join(''); $('acts').innerHTML = 'Actions' + Array.from({ length: D.hero.acts }, (_, i) => `<i class="${i < acts ? 'on' : ''}"></i>`).join(''); $('bar').className = busy ? 'wait' : ''; const f = foes.filter((q) => q.hp > 0).map((q) => [q.x, q.y, 'foe']); S.show(busy || over ? [] : [...[...(acts ? reach(hero, D.hero.walk).keys() : [])].slice(1).map((k) => [...k.split(',').map(Number), 'walk']), [hero.x, hero.y, 'here'], ...f]); if (!S.near) S.goal.f.copy(hero.f.base).multiplyScalar(0.35).setY(0.6); }
function mine() { turn++; theirTurn = false; acts = D.hero.acts; felled = []; fulls = 0; busy = false; pose(hero, 'ready', 1); say(turn === 1 ? 'Tap a tile to run. Tap an enemy: beside you she slashes, further off she steps through the shadows behind it.' : 'Tap yourself to turn round for free. A blow from the front she parries.'); refresh(); }

async function walk(u, path, ms = D.ms.step) {
  for (let i = 1; i < path.length; i++) { const [x, y] = path[i], a = S.at(...path[i - 1]), b = S.at(x, y); face(u, x, y); u.f.pose = u.hero ? 'run' : 'ready'; if (u.hero && i % 2) S.ghost(u.f, 0.28); sound(u.hero ? 'step' : u.kind === 'wick' ? 'skitter' : 'stomp', 0.3); await over2(ms, (k) => { u.f.base.lerpVectors(a, b, k); u.f.air = (u.hero ? 0.13 : u.kind === 'wick' ? 0.05 : 0.09) * Math.sin(Math.PI * k); u.f.s.sq = 1 + 0.05 * Math.cos(Math.PI * 2 * k); }); u.x = x; u.y = y; } u.f.air = 0; pose(u, 'ready', 0.9);
}
async function impact(p, d, big) { U.imp.value = big ? 1 : 0; S.shake = big ? 1 : 0.6; S.burst(p, big ? 44 : 26, d); S.slash(p, big ? 4.6 : 3.4); stop = big ? D.ms.hit * 1.5 : D.ms.hit; await wait(1); U.imp.value = 0; }
async function harm(u, n, d) { u.hp -= n; u.f.flash = 1; pose(u, 'hurt', 1.16); number(u, n); sound('break', 0.6); const o = u.f.off; over2(260, (k) => { o.set(d[0] * 0.28 * Math.sin(Math.PI * Math.min(1, k * 1.4)), 0, d[1] * 0.28 * Math.sin(Math.PI * Math.min(1, k * 1.4))); }); }
async function finish(u) {
  const full = !fulls++, last = foes.every((q) => q.hp <= 0 || q === u); felled.push(u.kind); if (fin.has('ground', 'rogue-f', u.kind)) {
    document.body.classList.add('movie'); const run = async (long, step) => { movie = { skip: false }; let t = 0; await new Promise((ok) => { movie.step = (dt) => { t += dt; step(t, dt); if (t >= long || movie.skip) ok(); }; }); const on = !movie.skip; movie = null; return on; }; let on = true; if (full) { cut.start(FACE); sound('whoosh', 0.9, 0.8); on = await run(N.cut, (t) => cut.step(t)); cut.end(); }
    if (on && fin.start('rogue-f', felled, { full })) { sound('knife', 1, 0.85); let b = 0; on = await run(fin.long, (t, dt) => { fin.step(dt); fin.draw(); if (!b && t > fin.cut) { b = 1; sound('break', 0.9, 0.85); } }); } if (last && fin.poster('rogue-f', 'Bryn')) { sound('bell', 0.8, 0.8); await run(fin.long, (t, dt) => { fin.step(dt); fin.draw(); }); } fin.end(); document.body.classList.remove('movie'); }
}
async function die(u) { u.hp = 0; pose(u, 'hurt', 1.1); S.burst(u.f.base, 40, [0, 0], 0.7); sound('fall', 0.6); await over2(620, (k) => { u.f.s.u.gone.value = k; }); S.drop(u.f); }
const ahead = (u, v) => { const a = [v.x - u.x, v.y - u.y], l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l]; };
const apart = (u, v, d) => { const k = u.kind === 'toller' || v.kind === 'toller' ? 0.34 : 0.2; u.f.push = [-d[0] * k, -d[1] * k]; v.f.push = [d[0] * k, d[1] * k]; u.f.top = 4; v.f.top = 0; }; // a little further from each other while the camera is close
async function blow(u, v, n, jump) { // the drawings of one attack: wound up, held, struck
  const d = ahead(u, v); apart(u, v, d); const kill = v.hp <= n; S.dive(u.f.base, v.f.base, v.kind === 'toller' || u.kind === 'toller');
  if (jump) { pose(u, 'leap', 1.2); u.f.air = 0.85; sound('whoosh', 0.8); await wait(170); await over2(110, (k) => { u.f.air = 0.85 * (1 - k * k); u.f.off.set(d[0] * 0.3 * k, 0, d[1] * 0.3 * k); }); pose(u, 'land', 0.8); }
  else { pose(u, 'wind', 0.92); await over2(D.ms.wind + 170, (k) => { u.f.off.set(-d[0] * 0.14 * ease(k), 0, -d[1] * 0.14 * ease(k)); }); S.ghost(u.f, 0.5); pose(u, 'slash', 1.1); sound('knife', 0.9); u.f.off.set(d[0] * 0.26, 0, d[1] * 0.26); }
  sound('cleave', 0.6, 1.2); harm(v, n, d); await impact(v.f.base, d, kill || jump); await wait(D.ms.hold); if (kill) { await finish(v); await die(v); } else pose(v, 'ready', 0.95); await wait(120); u.f.off.set(0, 0, 0); pose(u, 'ready', 0.94); u.f.top = 0; S.away();
}
async function shadow(v) { // out of one place in torn ink, into another above its back
  const b = v.f.dir, spots = [[v.x - b[0], v.y - b[1]], [v.x + b[1], v.y + b[0]], [v.x - b[1], v.y - b[0]], [v.x + b[0], v.y + b[1]]].filter(([x, y]) => free(x, y)); if (!spots.length) return false; face(hero, v.x, v.y); pose(hero, 'fade', 1.06); sound('whoosh', 0.7, 0.8); S.burst(hero.f.base, 22, [0, 0], 0.9); await over2(D.ms.fade + 80, (k) => { hero.f.s.u.gone.value = k; }); [hero.x, hero.y] = spots[0]; hero.f.base.copy(S.at(...spots[0])); face(hero, v.x, v.y); pose(hero, 'leap', 1.1); hero.f.air = 0.95; S.dive(hero.f.base, v.f.base, v.kind === 'toller'); over2(150, (k) => { hero.f.s.u.gone.value = 1 - k; }); const back = v.f.dir[0] === hero.f.dir[0] && v.f.dir[1] === hero.f.dir[1]; await wait(190); await blow(hero, v, back ? 2 : 1, true); return true;
}
async function act(x, y) {
  if (busy || over) return; const v = who(x, y); if (v === hero) { const d = hero.f.dir; hero.f.dir = [-d[1], d[0]]; hero.f.s.sq = 0.92; sound('step', 0.3); return; } if (!acts) return; busy = true;
  if (v) { const near = by(hero, v); if (!near && dist(hero, v) > D.hero.step) { say('Too far for a Shadow Step. Run closer.'); busy = false; return; } acts--; refresh(); if (near) { face(hero, x, y); const back = v.f.dir[0] === hero.f.dir[0] && v.f.dir[1] === hero.f.dir[1]; await blow(hero, v, back ? 2 : 1); } else if (!(await shadow(v))) { acts++; say('No room beside it.'); } if (v.hp > 0) face(v, hero.x, hero.y); }
  else { const m = reach(hero, D.hero.walk); if (!m.has([x, y] + '')) { busy = false; return; } acts--; refresh(); await walk(hero, route(m, x, y)); }
  if (foes.every((q) => q.hp <= 0)) return end('won'); busy = false; if (!acts) await theirs(); else refresh();
}
async function theirs() {
  busy = theirTurn = true; acts = 0; refresh(); say('Whoever she faces, she parries.'); await wait(350); for (const u of foes) { if (u.hp <= 0 || hero.hp <= 0) continue;
    if (!by(u, hero)) { const m = reach(u, D.foes[u.kind].walk), l = [...m.keys()].map((k) => k.split(',').map(Number)).sort((a, b) => Math.abs(a[0] - hero.x) + Math.abs(a[1] - hero.y) - Math.abs(b[0] - hero.x) - Math.abs(b[1] - hero.y)), p = route(m, ...l[0]); if (p.length > 1) await walk(u, p, 175); face(u, hero.x, hero.y); } if (!by(u, hero)) continue;
    const d = ahead(u, hero); apart(u, hero, d); const front = hero.f.dir[0] === -u.f.dir[0] && hero.f.dir[1] === -u.f.dir[1]; face(u, hero.x, hero.y); S.dive(u.f.base, hero.f.base, u.kind === 'toller'); pose(u, 'wind', 1.12); sound('warn', 0.4); await wait(D.ms.foeWind); if (front) pose(hero, 'guard', 0.95); await wait(110); S.ghost(u.f, 0.4); pose(u, 'slash', 1.12); u.f.off.set(d[0] * 0.2, 0, d[1] * 0.2); sound(u.kind === 'toller' ? 'ram' : 'claw', 0.8);
    if (front) { sound('knife', 0.8, 1.3); number(hero, 'Parried'); S.burst(hero.f.base, 14, d, 0); S.shake = 0.5; stop = D.ms.hit; } else { harm(hero, 1, d); await impact(hero.f.base, d, u.kind === 'toller'); refresh(); $('bar').className = 'wait'; } await wait(D.ms.hold + 60); u.f.off.set(0, 0, 0); pose(u, 'ready', 0.95); if (hero.hp <= 0) { pose(hero, 'kneel', 0.9); await wait(700); pose(hero, 'down', 0.85); sound('fall', 0.6); await wait(900); S.away(); return end('lost'); } pose(hero, 'ready', 0.95); await wait(160); S.away(); await wait(260); }
  mine();
}
function end(how) { over = how; busy = true; refresh(); if (how === 'won') { pose(hero, 'won', 1); S.near = { yaw: S.now.yaw + 0.3, pitch: 0.24, dist: 5.2 * Math.max(1, 0.8 / S.cam.aspect), f: hero.f.base.clone().setY(0.75) }; hero.f.dir = Math.abs(S.toCam.x) > Math.abs(S.toCam.z) ? [Math.sign(S.toCam.x), 0] : [0, Math.sign(S.toCam.z)]; } setTimeout(() => { $('card').className = 'on'; $('card').innerHTML = `<span>${how === 'won' ? 'No one left standing' : 'She falls'}</span><p>Everything you saw standing on the board was a flat drawing.</p><button id="again">Play it again</button>`; $('again').onclick = start; }, how === 'won' ? 2600 : 500); }

// ---- controls: tap to act, drag to turn the view, pinch or wheel to come closer
const pts = new Map(); let moved = 0, pinch = 0; const cv = $('c');
cv.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; try { cv.setPointerCapture(e.pointerId); } catch { /* gone already */ } });
cv.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (pts.size === 2) { const [a, b] = [...pts.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) S.goal.dist = Math.max(D.cam.min, Math.min(D.cam.max, (S.goal.dist * pinch) / l)); pinch = l; return; } if (moved < 9) return; S.goal.yaw -= dx * 0.006; S.goal.pitch = Math.max(0.24, Math.min(1.05, S.goal.pitch + dy * 0.004)); });
const up = (e) => { if (pts.delete(e.pointerId) && moved < 9 && e.type === 'pointerup' && !pinch) touch(e.clientX, e.clientY); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', (e) => { S.goal.dist = Math.max(D.cam.min, Math.min(D.cam.max, S.goal.dist * Math.exp(e.deltaY * 0.001))); }, { passive: true });
function touch(X, Y) { // whoever's body the finger is nearest to, else the tile
  let best = null; for (const u of all()) { if (u.hp <= 0) continue; const a = S.spot(u.f.base, 0.1), b = S.spot(u.f.base, u.kind === 'toller' ? 1.7 : 1.2), h = Math.max(18, a[1] - b[1]), y = Math.max(b[1], Math.min(a[1], Y)), k = Math.hypot(X - a[0], (Y - y) * 1.4) / h + Math.abs(Y - (a[1] + b[1]) / 2) / h * 0.4; if (k < 0.55 && (!best || k < best.k)) best = { u, k }; }
  return best ? act(best.u.x, best.u.y) : act(...S.pick(X, Y));
}
$('end').onclick = () => { if (!busy && !over) theirs(); }; addEventListener('keydown', (e) => { if (e.key === 'Enter' && document.activeElement !== $('end')) $('end').click(); if (e.key === 'q') S.goal.yaw += 0.6; if (e.key === 'e') S.goal.yaw -= 0.6; }); addEventListener('pointerdown', (e) => { if (movie && e.target.closest('#f3-fin,#f3-cut')) movie.skip = true; }, true);

let was = performance.now(), fps = 60;
function tick(ms) { const dt = Math.min(0.05, ms / 1000); if (movie) { movie.step(dt); return; } if (stop > 0) { stop -= ms; S.render(); return; } for (const c of [...clocks]) { c.t -= ms; c.f?.(Math.min(1, 1 - Math.max(0, c.t) / c.all)); if (c.t <= 0) { clocks.splice(clocks.indexOf(c), 1); c.ok(); } } S.frame(dt); S.render(); for (const t of [...texts]) { t.t += ms; const [x, y] = S.spot(t.u.f.base, 1.7 + t.t * 0.0006); t.e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; t.e.style.opacity = Math.min(1, (900 - t.t) / 300); if (t.t > 900) { t.e.remove(); texts.splice(texts.indexOf(t), 1); } } }
function loop(now) { const ms = now - was; was = now; fps += (1000 / Math.max(1, ms) - fps) * 0.05; tick(Math.min(ms, 50)); requestAnimationFrame(loop); }
const saying = setInterval(() => { $('load').textContent = words(); }, 250); S.load().catch((e) => { clearInterval(saying); $('load').innerHTML = '<button onclick="location.reload()">The connection was lost. Try again</button>'; throw e; }).then(() => { clearInterval(saying); start(); S.frame(0.001); S.render(); $('load').className = 'off'; cut.load(FACE); fin.load(['ground', 'rogue-f', 'wick', 'toller', 'poster-f']); if (!Q.has('test')) requestAnimationFrame((t) => { was = t; loop(t); }); window.__drawn = { ready: true, S, act, tick, touch, end: () => $('end').click(), get fps() { return fps; }, state: () => ({ busy, over, acts, movie: !!movie, hero: { x: hero.x, y: hero.y, hp: hero.hp }, foes: foes.map((f) => ({ kind: f.kind, x: f.x, y: f.y, hp: f.hp })) }) }; });
