// A battlefield made only of drawings (drawn.html). A small stand-in fight: a Rogue, a Hunter and a Mage against five Wicks and a Toller, to see
// whether swapping drawings in a real space feels like the 3D fight, and what painted effects look like in it. The Rogue's kills in one turn
// build up to the game's own painted Finish.
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '../fight3d/finale.css';
import './drawn.css';
import { Vector3 } from 'three';
import { D } from './data.js';
import { Stage, U } from './stage.js';
import { FINALE as N } from '../fight3d/data.js';
import { CutIn } from '../fight3d/cutin.js';
import { words } from '../fight3d/fetch.js';
import { Finale } from '../fight3d/finale.js';

const $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search), BASE = import.meta.env.BASE_URL, small = matchMedia('(pointer: coarse)').matches, S = new Stage($('c'), small), cut = new CutIn($('f3-cut'), BASE), fin = new Finale($('f3-fin'), BASE, small), FACE = `${BASE}portraits/storm-f1.webp`, M = D.ms, L = D.light, V3 = (x, y, z) => new Vector3(x, y, z);
let squad = [], foes = [], sel = null, art = '', blocked = new Set(), theirTurn = false, busy = true, over = null, turn = 0, felled = [], movie = null, stop = 0; const clocks = [], kept = {}, texts = [], ONE = ['warn'], seen = { fin: '' };
const sound = (n, v = 0.7, r = 1) => { const a = (kept[n] ??= (ONE.includes(n) ? [1] : [1, 2]).map((i) => new Audio(`${BASE}fight3d/sound/${n}-${i}.mp3`))), x = a[Math.floor(Math.random() * a.length)]; x.currentTime = 0; x.volume = v; x.playbackRate = r * (0.95 + Math.random() * 0.1); x.play().catch(() => {}); };
const wait = (ms) => new Promise((ok) => clocks.push({ t: ms, ok })), over2 = (ms, f) => new Promise((ok) => clocks.push({ t: ms, all: ms, f, ok })), ease = (x) => 1 - (1 - x) ** 3;
const all = () => [...squad, ...foes], up = (l) => l.filter((u) => u.hp > 0), who = (x, y) => all().find((u) => u.hp > 0 && u.x === x && u.y === y), free = (x, y) => D.board[y]?.[x] !== undefined && !blocked.has(x + ',' + y) && !who(x, y), dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)), by = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
const say = (t) => { $('say').textContent = t; }, face = (u, x, y) => { const a = x - u.x, b = y - u.y; if (a || b) u.f.dir = Math.abs(a) >= Math.abs(b) ? [Math.sign(a), 0] : [0, Math.sign(b)]; }, pose = (u, p, sq = 1.12) => { u.f.pose = p; u.f.s.sq = sq; }, chest = (u, h = 0.85) => u.f.base.clone().setY(u.kind === 'toller' ? h * 1.35 : u.kind === 'wick' ? h * 0.8 : h);
const number = (u, t, c = 'var(--bone)') => { const e = document.createElement('div'); e.className = 'n'; e.textContent = t; e.style.color = c; const [x, y] = S.spot(u.f.base, 1.7); e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; document.body.append(e); texts.push({ e, u, t: 0 }); };
const ahead = (u, v) => { const a = [v.x - u.x, v.y - u.y], l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l]; }, stars = (...l) => { for (const u of all()) u.f.star = l.includes(u); };

function start() {
  S.clear(); S.away(); blocked = new Set(); foes = []; squad = []; over = null; turn = 0; D.board.forEach((r, y) => [...r].forEach((c, x) => { if (D.props[c]) { S.prop(D.props[c], x, y); blocked.add(x + ',' + y); } const h = { R: 'rogue', H: 'hunter', M: 'mage' }[c]; if (h) squad.push({ kind: h, hero: true, x, y, hp: D.heroes[h].hp, acts: 0, f: S.figure(h, x, y, [0, -1]) }); const k = { w: 'wick', T: 'toller' }[c]; if (k) foes.push({ kind: k, x, y, hp: D.foes[k].hp, f: S.figure(k, x, y, [0, 1]) }); }));
  squad.sort((a, b) => Object.keys(D.heroes).indexOf(a.kind) - Object.keys(D.heroes).indexOf(b.kind)); for (const u of foes) if (u.kind === 'wick') S.lights.push({ p: u.f.p, c: L.candle, r: 1.9, k: 0.42, stay: true, f: u.x, of: u.f, who: u }); $('card').className = ''; mine();
}
function reach(u, n) { const m = new Map([[u.x + ',' + u.y, null]]); let l = [[u.x, u.y]]; for (let i = 0; i < n; i++) { const q = []; for (const [x, y] of l) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = [x + a, y + b]; if (free(...k) && !m.has(k + '')) { m.set(k + '', [x, y]); q.push(k); } } l = q; } return m; }
const route = (m, x, y) => { const l = []; for (let k = [x, y]; k; k = m.get(k + '')) l.unshift(k); return l; };
const can = (u, a, v) => dist(u, v) <= D.arts[a].reach && (a !== 'slash' || by(u, v));

function pick(u, a) { sel = u; art = a ?? D.heroes[u.kind].at[0]; say(D.arts[art].say); refresh(); }
function refresh() {
  $('who').textContent = over ? '' : theirTurn ? 'They come for you' : D.heroes[sel.kind].name; const pips = (n, m, c) => Array.from({ length: m }, (_, i) => `<i class="${c}${i < n ? ' on' : ''}"></i>`).join('');
  $('squad').innerHTML = squad.map((u) => `<button data-who="${u.kind}" class="${u === sel ? 'on' : ''}" ${u.hp > 0 ? '' : 'disabled'} aria-label="${D.heroes[u.kind].name}: ${u.hp} health, ${u.acts} actions"><img src="${BASE}paper/face-${u.kind}.webp" alt=""><span>${pips(u.hp, D.heroes[u.kind].hp, 'h')}<br>${pips(u.acts, D.heroes[u.kind].acts, 'a')}</span></button>`).join('');
  $('arts').innerHTML = D.heroes[sel.kind].at.map((a) => `<button data-art="${a}" class="${a === art ? 'on' : ''}" ${sel.acts >= D.arts[a].cost ? '' : 'disabled'}>${D.arts[a].name}<small>${pips(D.arts[a].cost, D.arts[a].cost, 'a')}</small></button>`).join('');
  $('bar').className = busy ? 'wait' : ''; document.body.classList.toggle('acting', busy && !theirTurn); S.show(busy || over ? [] : [...[...(sel.acts ? reach(sel, D.heroes[sel.kind].walk).keys() : [])].slice(1).map((k) => [...k.split(',').map(Number), 'walk']), [sel.x, sel.y, 'here'], ...up(squad).filter((u) => u !== sel && u.acts).map((u) => [u.x, u.y, 'mate']), ...(sel.acts >= D.arts[art].cost ? up(foes).filter((v) => can(sel, art, v)).map((v) => [v.x, v.y, 'foe']) : [])]);
  if (!S.near) S.goal.f.copy(sel.f.base).multiplyScalar(0.35).setY(0.6);
}
function mine() { turn++; theirTurn = false; felled = []; for (const u of up(squad)) { u.acts = D.heroes[u.kind].acts; pose(u, 'ready', 1); } busy = false; pick(sel?.hp > 0 ? sel : up(squad)[0]); if (turn === 1) say('Pick somebody below. Tap a tile to run, an enemy to attack.'); }

// ---- running: the drawings of a stride, one after another
async function walk(u, path, ms = M.step) {
  const run = D.run[u.kind]; if (path.length < 2) return; [u.x, u.y] = path.at(-1); u.f.lean = 0.10; let step = 0;
  for (let i = 1; i < path.length; i++) { const a = S.at(...path[i - 1]), b = S.at(...path[i]), d = [path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]]; u.f.dir = d; if (u.hero && i % 2) S.ghost(u.f, 0.2); sound(u.hero ? 'step' : u.kind === 'wick' ? 'skitter' : 'stomp', 0.25); const at = step; await over2(ms, (k) => { u.f.pose = run[Math.floor((at + k) * 2) % run.length]; u.f.base.lerpVectors(a, b, k); u.f.air = (u.hero ? 0.10 : u.kind === 'wick' ? 0.05 : 0.09) * Math.abs(Math.sin(Math.PI * (at + k))); }); step++; if (u.hero && i % 2 === 0) S.burst(u.f.base.clone().setY(-0.6), 3, d.map((x) => -x * 0.4), 0.2, D.ink.bone); }
  u.f.air = 0; u.f.lean = 0; pose(u, 'ready', 0.9); await wait(60);
}

// ---- hits
async function impact(p, d, big, { cut: line = true, main = D.ink.red, light = L.bone } = {}) { U.imp.value = big ? 1 : 0; S.shake = Math.max(S.shake, big ? 1 : 0.6); S.burst(p, big ? 44 : 26, d, 0.4, main); if (line) S.slash(p, big ? 4.6 : 3.4); S.light(p.clone().setY(1), light, 4, big ? 1.6 : 1.0, 380); S.gust(p, big ? 1.4 : 0.8); stop = big ? M.hit * 1.5 : M.hit; await wait(1); U.imp.value = 0; }
function harm(u, n, d) { u.hp = Math.max(0, u.hp - n); u.f.flash = 1; pose(u, 'hurt', 1.16); u.f.lean = -0.16; number(u, n); sound('break', 0.6); const o = u.f.off; over2(280, (k) => { const q = 0.30 * Math.sin(Math.PI * Math.min(1, k * 1.4)); o.set(d[0] * q, 0, d[1] * q); }).then(() => { u.f.lean = 0; }); }
async function die(u) { S.lights = S.lights.filter((l) => l.who !== u); pose(u, 'hurt', 1.1); S.burst(u.f.base, 40, [0, 0], 0.7); sound('fall', 0.6); await over2(560, (k) => { u.f.s.u.gone.value = k; }); S.drop(u.f); }
const settle = (l) => Promise.all(l.map((v) => (v.hp <= 0 ? die(v) : (pose(v, 'ready', 0.95), wait(1))))); // everybody who was hit falls or stands up again

// ---- the Rogue's kills in one turn: one is a slash, two show her eyes, three the painted scene, and the poster if that was the last of them
async function play(long, step) { movie = { skip: false }; let t = 0; await new Promise((ok) => { movie.step = (dt) => { t += dt; step(t, dt); if (t >= long || movie.skip) ok(); }; }); const on = !movie.skip; movie = null; return on; }
async function chain(v) {
  felled.push(v.kind); const n = felled.length; seen.fin += n; if (n === 2) { cut.start(FACE); sound('whoosh', 0.9, 0.8); await play(N.cut, (t) => cut.step(t)); cut.end(); } if (n < 3 || !fin.has('ground', 'rogue-f', ...new Set(felled))) return; document.body.classList.add('movie');
  if (fin.start('rogue-f', felled, { full: true })) { sound('knife', 1, 0.85); let b = 0; await play(fin.long, (t, dt) => { fin.step(dt); fin.draw(); if (!b && t > fin.cut) { b = 1; sound('break', 0.9, 0.85); } }); } if (!up(foes).length && fin.poster('rogue-f', 'Bryn')) { sound('bell', 0.8, 0.8); await play(fin.long, (t, dt) => { fin.step(dt); fin.draw(); }); } fin.end(); document.body.classList.remove('movie');
}

// ---- blades: wound up, one smeared drawing, the blow, through, and up again
const apart = (u, v, d) => { const k = u.kind === 'toller' || v.kind === 'toller' ? 0.34 : 0.2; u.f.push = [-d[0] * k, -d[1] * k]; v.f.push = [d[0] * k, d[1] * k]; u.f.top = 4; v.f.top = 0; stars(u, v); };
async function blow(u, v, n, jump) {
  const d = ahead(u, v), kill = v.hp <= n; apart(u, v, d); S.dive(u.f.base, v.f.base, v.kind === 'toller'); const o = u.f.off;
  if (jump) { pose(u, 'leap', 1.2); u.f.air = 0.85; sound('whoosh', 0.8); await wait(170); await over2(110, (k) => { u.f.air = 0.85 * (1 - k * k); o.set(d[0] * 0.3 * k, 0, d[1] * 0.3 * k); }); pose(u, 'land', 0.8); }
  else { pose(u, 'wind', 0.92); u.f.lean = -0.10; await over2(M.wind + 130, (k) => { o.set(-d[0] * 0.16 * ease(k), 0, -d[1] * 0.16 * ease(k)); }); S.ghost(u.f, 0.5); u.f.lean = 0.16; pose(u, 'smear', 1.02); sound('knife', 0.9); await over2(M.smear, (k) => { o.set(d[0] * (0.3 * k - 0.1), 0, d[1] * (0.3 * k - 0.1)); }); pose(u, 'slash', 1.08); o.set(d[0] * 0.28, 0, d[1] * 0.28); }
  sound('cleave', 0.6, 1.2); harm(v, n, d); await impact(v.f.base, d, kill || jump); await wait(M.hold); u.f.lean = 0; if (!jump) { pose(u, 'through', 0.97); await wait(M.through); } if (kill) { await chain(v); await die(v); } else pose(v, 'ready', 0.95); pose(u, 'rise', 0.98); await over2(M.rise + 40, (k) => { o.set(d[0] * 0.28 * (1 - k), 0, d[1] * 0.28 * (1 - k)); }); o.set(0, 0, 0); pose(u, 'ready', 0.97); u.f.push = v.f.push = null; u.f.top = 0;
}
async function shadow(u, v) { // out of one place in torn ink, into another above its back
  const b = v.f.dir, at = [[v.x - b[0], v.y - b[1]], [v.x + b[1], v.y + b[0]], [v.x - b[1], v.y - b[0]], [v.x + b[0], v.y + b[1]]].filter(([x, y]) => free(x, y) || who(x, y) === u)[0]; if (!at) return false; face(u, v.x, v.y); pose(u, 'fade', 1.06); sound('whoosh', 0.7, 0.8); S.burst(u.f.base, 22, [0, 0], 0.9); await over2(M.fade + 60, (k) => { u.f.s.u.gone.value = k; }); [u.x, u.y] = at; u.f.base.copy(S.at(...at)); face(u, v.x, v.y); pose(u, 'leap', 1.1); u.f.air = 0.95; S.burst(u.f.base.clone().setY(0.9), 18, [0, 0], 0.95); over2(150, (k) => { u.f.s.u.gone.value = 1 - k; }); const back = behind(u, v); S.dive(u.f.base, v.f.base, v.kind === 'toller'); await wait(150); await blow(u, v, back ? 2 : 1, true); return true;
}
const behind = (u, v) => v.f.dir[0] === u.f.dir[0] && v.f.dir[1] === u.f.dir[1];

// ---- arrows
async function fly(name, a, b, ms, len, light, each) { const o = S.fx(name, 880, 1.2), d = V3().subVectors(b, a), l = d.length(), p = V3(), glow = light && S.light(a, light, 3.2, 1.1, 1e6); await over2(Math.max(90, l * ms), (k) => { p.lerpVectors(a, b, k); const long = Math.min(len, 0.5 + l * k); S.aim(o, p.clone().addScaledVector(d, -long * 0.38 / l), d, long, len * o.ratio); if (glow) glow.p.copy(p); if (S.near) S.near.f.lerpVectors(a, b, 0.15 + 0.85 * k).setY(0.85); each?.(k, p); }); S.lose(o); if (glow) glow.ms = 1; }
async function bow(u, v, heavy) {
  const d = ahead(u, v), line = heavy ? up(foes).filter((q) => { const x = q.x - u.x, y = q.y - u.y, a = x * d[0] + y * d[1]; return a > 0.2 && a < 9.5 && Math.abs(x * d[1] - y * d[0]) < 0.75; }).sort((p, q) => dist(u, p) - dist(u, q)) : [v]; face(u, v.x, v.y); stars(u, ...line); S.shot(u.f.base, v.f.base, 0.12, heavy ? 4.4 : 5.2); pose(u, 'draw', 0.94); u.f.lean = -0.05; sound('bow', 0.7, heavy ? 0.7 : 1); const hand = chest(u, 1.05);
  if (heavy) { const g = S.light(hand, L.gold, 3.4, 0.2, 1e6); await over2(620, (k) => { g.k = 0.2 + 1.3 * k; if (Math.random() < 0.35) S.burst(u.f.base.clone().setY(0.2), 2, [-d[0] * 0.5, -d[1] * 0.5], 0.2, D.ink.green); S.shake = 0.22 * k; }); g.ms = 1; } else await wait(M.draw);
  pose(u, 'loose', 1.06); u.f.lean = 0.05; sound('arrow', 0.8, heavy ? 0.75 : 1); S.light(hand, L.gold, 3.5, 1.4, 220); S.gust(u.f.base, 0.8); const n = D.arts[heavy ? 'pierce' : 'bow'].hit, struck = new Set(), end = heavy ? line.at(-1) : v, to = chest(end); if (heavy) to.addScaledVector(V3(d[0], 0, d[1]), 1.6); const from = hand.clone().addScaledVector(V3(d[0], 0, d[1]), 0.6);
  const strike = (q) => { struck.add(q); harm(q, n, d); S.pop('fx-hitarrow', chest(q), heavy ? 2.5 : 1.8, 320); S.light(chest(q), L.gold, 4, 1.5, 320); S.burst(q.f.base, heavy ? 30 : 20, d, 0.4, D.ink.green); S.gust(q.f.base, 1); S.shake = heavy ? 1 : 0.6; sound('break', 0.5); };
  await fly(heavy ? 'fx-pierce' : 'fx-arrow', from, to, heavy ? 58 : M.arrow, heavy ? 3.3 : 1.7, L.gold, (k, p) => { if (heavy) { if (Math.random() < 0.6) S.burst(p.clone().setY(p.y - 0.8), 2, [0, 0], 0.15, D.ink.green); for (const q of line) if (!struck.has(q) && p.distanceTo(chest(q)) < 0.75) strike(q); } }); for (const q of line) if (!struck.has(q)) strike(q); if (S.near) S.near.f.copy(v.f.base).setY(0.85); stop = M.hit; await wait(heavy ? 420 : 340); u.f.lean = 0; pose(u, 'ready', 0.96); await settle(line);
}
// ---- spells
async function bolt(u, v) {
  const d = ahead(u, v); face(u, v.x, v.y); stars(u, v); S.shot(u.f.base, v.f.base, 0.12); pose(u, 'draw', 0.94); sound('spell', 0.7); const hand = chest(u, 1.1), g = S.light(hand, L.violet, 3.4, 0.3, 1e6); await over2(M.draw + 60, (k) => { g.k = 0.3 + 1.0 * k; }); g.ms = 1; pose(u, 'loose', 1.08); u.f.lean = 0.08; S.light(hand, L.violet, 4, 1.6, 240); await fly('fx-bolt', hand.clone().addScaledVector(V3(d[0], 0, d[1]), 0.7), chest(v), M.bolt, 1.9, L.violet, (k, p) => { if (Math.random() < 0.5) S.burst(p.clone().setY(p.y - 0.8), 1, [0, 0], 0.4, D.ink.violet); });
  harm(v, D.arts.bolt.hit, d); S.pop('fx-hitbolt', chest(v), 2.1, 340); sound('zap', 0.6); await impact(v.f.base, d, false, { cut: false, main: D.ink.violet, light: L.violet }); await wait(340); u.f.lean = 0; pose(u, 'ready', 0.96); await settle([v]);
}
async function lightning(u, v) {
  const K = D.arts.chain, l = [v]; while (l.length <= K.jumps) { const a = l.at(-1), q = up(foes).filter((x) => !l.includes(x) && Math.hypot(x.x - a.x, x.y - a.y) <= K.gap).sort((x, y) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y))[0]; if (!q) break; l.push(q); }
  face(u, v.x, v.y); stars(u, ...l); S.shot(u.f.base, v.f.base, 0.1, 4.8); pose(u, 'high', 0.94); sound('spell', 0.8, 0.8); const top = chest(u, 2.0), g = S.light(top, L.violet, 5, 0.3, 1e6); await over2(560, (k) => { g.k = (0.4 + 1.2 * k) * (0.7 + 0.3 * Math.random()); S.shake = 0.2 * k; }); pose(u, 'loose', 1.1); u.f.lean = 0.08; g.ms = 1; const mid = l.reduce((p, q) => p.add(q.f.base), V3()).divideScalar(l.length); S.look(mid, 6.4 + 0.9 * l.length, 0.42, S.now.yaw); const live = []; let a = chest(u, 1.2);
  for (const q of l) { const b = chest(q), d = V3().subVectors(b, a), z = [0, 1].map((i) => ({ o: S.fx('fx-zap', 885 + i, 1.5 - 0.2 * i), a: a.clone(), b: b.clone(), i })); live.push(...z); harm(q, K.hit, [d.x / d.length(), d.z / d.length()]); S.pop('fx-hitbolt', b, 1.7, 300); S.light(b, L.violet, 4.5, 1.7, 420); S.burst(q.f.base, 16, [0, 0], 0.4, D.ink.violet); S.shake = 0.8; S.gust(q.f.base, 1); sound('zap', 0.8); stop = 45; await over2(130, () => crackle(live)); a = b; }
  await over2(260, (k) => { crackle(live, 1 - k); }); for (const z of live) S.lose(z.o); await wait(120); u.f.lean = 0; pose(u, 'ready', 0.96); await settle(l);
}
const crackle = (l, on = 1) => { for (const z of l) { const d = V3().subVectors(z.b, z.a), n = d.length(); S.aim(z.o, V3().lerpVectors(z.a, z.b, 0.5), d, n * 1.08, 0.75 + 0.5 * Math.random()); z.o.u.flip.value = Math.random() < 0.5 ? 1 : -1; z.o.u.fade.value = on * (z.i ? 0.35 + 0.65 * Math.random() : 1); } };
async function flame(u, x, y) {
  const p = S.at(x, y), l = up(foes).filter((q) => Math.max(Math.abs(q.x - x), Math.abs(q.y - y)) <= 1); face(u, x, y); stars(u, ...l); S.near = { yaw: Math.atan2(u.f.dir[0], u.f.dir[1]) + 0.55, pitch: 0.2, dist: 4.6 * Math.max(1, 0.85 / S.cam.aspect), f: u.f.base.clone().setY(1.05), shot: true }; S.near.yaw = S.now.yaw + Math.atan2(Math.sin(S.near.yaw - S.now.yaw), Math.cos(S.near.yaw - S.now.yaw)); pose(u, 'high', 0.92); sound('spell', 0.8, 0.7); const g = S.light(chest(u, 1.9), L.fire, 5, 0.3, 1e6); await over2(760, (k) => { g.k = 0.3 + 1.4 * k; S.gust(u.f.base, 0.8 * k, 1.5); }); g.ms = 1;
  S.look(p, 7.4, 0.44, S.now.yaw); const c = S.flat('fx-circle', p, 0.1), w = S.light(p.clone().setY(0.3), L.fire, 5, 0.2, 1e6); sound('warn', 0.5, 0.8); await over2(560, (k) => { const s = 3.5 * ease(k); c.scale.set(s, s, 1); c.rotation.z = k * 1.6; w.k = 0.2 + 0.8 * k; }); w.ms = 1; S.fire(p, 4.4); sound('flame', 0.9); await over2(90, (k) => { c.rotation.z = 1.6 + k * 0.3; });
  S.lose(c); S.scar(p, 3.3); S.light(p.clone().setY(0.8), L.fire, 8, 2.3, 1100); S.shake = 1.4; S.gust(p, 1.6, 5); S.burst(p, 60, [0, 0], 0.4, 0xe0601c); for (const q of l) harm(q, D.arts.flame.hit, dist(q, { x, y }) ? ahead({ x, y }, q) : [0, 0]); U.imp.value = 1; stop = 80; await wait(1); U.imp.value = 0; await over2(900, () => { S.shake = Math.max(S.shake, 0.18); }); pose(u, 'ready', 0.96); await settle(l);
}

// ---- what a tap does
async function act(x, y) {
  if (busy || over) return; const v = who(x, y), A = D.arts[art]; if (v?.hero) { if (v !== sel) return pick(v); const d = sel.f.dir; sel.f.dir = [-d[1], d[0]]; sel.f.s.sq = 0.92; sound('step', 0.3); return; }
  if (v || (art === 'flame' && dist(sel, { x, y }) <= A.reach && !reach(sel, D.heroes.mage.walk).has([x, y] + ''))) { // a step or a slash, whichever fits
    if (sel.kind === 'rogue' && v) art = by(sel, v) ? 'slash' : 'step'; const K = D.arts[art]; if (sel.acts < K.cost) { say(`${K.name} needs ${K.cost} actions. Pick another attack, or somebody else.`); return refresh(); } if (dist(sel, { x, y }) > K.reach) { say('Too far. Run closer.'); return refresh(); }
    busy = true; sel.acts -= K.cost; refresh(); const u = sel; if (art === 'slash') { face(u, x, y); await blow(u, v, behind(u, v) ? 2 : 1); } else if (art === 'step') { if (!(await shadow(u, v))) { u.acts += K.cost; say('No room beside it.'); } } else if (art === 'bow' || art === 'pierce') await bow(u, v, art === 'pierce'); else if (art === 'bolt') await bolt(u, v); else if (art === 'chain') await lightning(u, v); else await flame(u, x, y); if (v?.hp > 0) face(v, u.x, u.y); stars(); S.away(); await wait(140);
  } else { const m = reach(sel, D.heroes[sel.kind].walk); if (!sel.acts || !m.has([x, y] + '')) return; busy = true; sel.acts--; refresh(); await walk(sel, route(m, x, y)); }
  if (!up(foes).length) return end('won'); busy = false; if (!up(squad).some((u) => u.acts)) return theirs(); if (!sel.acts) pick(up(squad).find((u) => u.acts)); else { if (sel.acts < D.arts[art].cost) art = D.heroes[sel.kind].at[0]; refresh(); }
}
async function theirs() {
  busy = theirTurn = true; for (const u of squad) u.acts = 0; refresh(); say('A blow from the front the Rogue parries.'); await wait(300); const near = (u) => up(squad).sort((a, b) => Math.abs(a.x - u.x) + Math.abs(a.y - u.y) - Math.abs(b.x - u.x) - Math.abs(b.y - u.y))[0], go = [];
  for (const u of up(foes)) { const t = (u.at = near(u)); if (by(u, t)) continue; const m = reach(u, D.foes[u.kind].walk), l = [...m.keys()].map((k) => k.split(',').map(Number)).sort((a, b) => Math.abs(a[0] - t.x) + Math.abs(a[1] - t.y) - Math.abs(b[0] - t.x) - Math.abs(b[1] - t.y)); go.push(walk(u, route(m, ...l[0]), 165)); } await Promise.all(go); // all at once, or it takes for ever
  for (const u of up(foes)) { const h = up(squad).find((q) => by(u, q)); if (!h) { const t = near(u); face(u, t.x, t.y); continue; }
    const d = ahead(u, h), o = u.f.off; face(u, h.x, h.y); const front = h.kind === 'rogue' && h.f.dir[0] === -u.f.dir[0] && h.f.dir[1] === -u.f.dir[1]; apart(u, h, d); S.dive(u.f.base, h.f.base, u.kind === 'toller'); pose(u, 'wind', 1.12); u.f.lean = -0.08; sound('warn', 0.4); await wait(M.foeWind); if (front) pose(h, 'guard', 0.95); await wait(80); S.ghost(u.f, 0.4); u.f.lean = 0.12; if (u.kind === 'toller') { pose(u, 'smear', 1); await wait(60); } pose(u, 'slash', 1.1); o.set(d[0] * 0.2, 0, d[1] * 0.2); sound(u.kind === 'toller' ? 'ram' : 'claw', 0.8);
    if (front) { sound('knife', 0.8, 1.3); number(h, 'Parried'); S.burst(h.f.base, 14, d, 0); S.light(chest(h), L.bone, 3.5, 1.4, 260); S.shake = 0.5; stop = M.hit; } else { harm(h, 1, d); await impact(h.f.base, d, u.kind === 'toller'); refresh(); } await wait(M.hold); u.f.lean = 0; o.set(0, 0, 0); pose(u, 'ready', 0.95);
    if (h.hp <= 0) { if (h.kind === 'rogue') { pose(h, 'kneel', 0.9); await wait(500); pose(h, 'down', 0.85); sound('fall', 0.6); await wait(600); } else await die(h); } else pose(h, 'ready', 0.95); u.f.push = h.f.push = null; u.f.top = 0; await wait(110); if (!up(squad).length) { S.away(); return end('lost'); } }
  stars(); S.away(); await wait(200); mine();
}
function end(how) { over = how; busy = true; refresh(); if (how === 'won') { sel = up(squad).find((u) => u === sel) ?? up(squad)[0]; pose(sel, 'won', 1); stars(sel); S.near = { yaw: S.now.yaw + 0.3, pitch: 0.24, dist: 5.2 * Math.max(1, 0.8 / S.cam.aspect), f: sel.f.base.clone().setY(0.75) }; sel.f.dir = Math.abs(S.toCam.x) > Math.abs(S.toCam.z) ? [Math.sign(S.toCam.x), 0] : [0, Math.sign(S.toCam.z)]; } setTimeout(() => { $('card').className = 'on'; $('card').innerHTML = `<span>${how === 'won' ? 'No one left standing' : 'They fall'}</span><p>Everything you saw standing, flying or burning was a flat drawing.</p><button id="again">Play it again</button>`; $('again').onclick = start; }, how === 'won' ? 2600 : 500); }

// ---- controls: tap to act, drag to turn the view, pinch or wheel to come closer
const pts = new Map(); let moved = 0, pinch = 0; const cv = $('c');
cv.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; try { cv.setPointerCapture(e.pointerId); } catch { /* gone already */ } });
cv.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy); if (pts.size === 2) { const [a, b] = [...pts.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) S.goal.dist = Math.max(D.cam.min, Math.min(D.cam.max, (S.goal.dist * pinch) / l)); pinch = l; return; } if (moved < 9) return; S.goal.yaw -= dx * 0.006; S.goal.pitch = Math.max(0.24, Math.min(1.05, S.goal.pitch + dy * 0.004)); });
const lift = (e) => { if (pts.delete(e.pointerId) && moved < 9 && e.type === 'pointerup' && !pinch) touch(e.clientX, e.clientY); }; cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('wheel', (e) => { S.goal.dist = Math.max(D.cam.min, Math.min(D.cam.max, S.goal.dist * Math.exp(e.deltaY * 0.001))); }, { passive: true });
function touch(X, Y) { // whoever's body the finger is nearest to, else the tile
  let best = null; for (const u of all()) { if (u.hp <= 0) continue; const a = S.spot(u.f.base, 0.1), b = S.spot(u.f.base, u.kind === 'toller' ? 1.7 : 1.2), h = Math.max(18, a[1] - b[1]), y = Math.max(b[1], Math.min(a[1], Y)), k = Math.hypot(X - a[0], (Y - y) * 1.4) / h + Math.abs(Y - (a[1] + b[1]) / 2) / h * 0.4; if (k < 0.55 && (!best || k < best.k)) best = { u, k }; }
  return best ? act(best.u.x, best.u.y) : act(...S.pick(X, Y));
}
$('squad').onclick = (e) => { const b = e.target.closest('[data-who]'); if (b && !busy) pick(squad.find((u) => u.kind === b.dataset.who)); }; $('arts').onclick = (e) => { const b = e.target.closest('[data-art]'); if (b && !busy) pick(sel, b.dataset.art); };
$('end').onclick = () => { if (!busy && !over) theirs(); }; addEventListener('keydown', (e) => { if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') $('end').click(); if (e.key === 'q') S.goal.yaw += 0.6; if (e.key === 'e') S.goal.yaw -= 0.6; }); addEventListener('pointerdown', (e) => { if (movie && e.target.closest('#f3-fin,#f3-cut')) movie.skip = true; }, true);

let was = performance.now(), fps = 60;
function tick(ms) { const dt = Math.min(0.05, ms / 1000); if (movie) { movie.step(dt); return; } if (stop > 0) { stop -= ms; S.render(); return; } for (const c of [...clocks]) { c.t -= ms; c.f?.(Math.min(1, 1 - Math.max(0, c.t) / c.all)); if (c.t <= 0) { clocks.splice(clocks.indexOf(c), 1); c.ok(); } } S.frame(dt); S.render(); for (const t of [...texts]) { t.t += ms; const [x, y] = S.spot(t.u.f.base, 1.7 + t.t * 0.0006); t.e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; t.e.style.opacity = Math.min(1, (900 - t.t) / 300); if (t.t > 900) { t.e.remove(); texts.splice(texts.indexOf(t), 1); } } }
function loop(now) { const ms = now - was; was = now; fps += (1000 / Math.max(1, ms) - fps) * 0.05; tick(Math.min(ms, 50)); requestAnimationFrame(loop); }
const saying = setInterval(() => { $('load').textContent = words(); }, 250); S.load().catch((e) => { clearInterval(saying); $('load').innerHTML = '<button onclick="location.reload()">The connection was lost. Try again</button>'; throw e; }).then(() => { clearInterval(saying); start(); S.frame(0.001); S.render(); $('load').className = 'off'; cut.load(FACE); fin.load(['ground', 'rogue-f', 'wick', 'toller', 'poster-f']); if (!Q.has('test')) requestAnimationFrame((t) => { was = t; loop(t); }); window.__drawn = { ready: true, S, act, tick, pick: (k, a) => pick(squad.find((u) => u.kind === k), a), who: () => ({ squad, foes }), touch, end: () => $('end').click(), get fps() { return fps; }, state: () => ({ busy, over, movie: !!movie, sel: sel?.kind, art, fin: seen.fin, squad: squad.map((f) => ({ kind: f.kind, x: f.x, y: f.y, hp: f.hp, acts: f.acts })), foes: foes.map((f) => ({ kind: f.kind, x: f.x, y: f.y, hp: f.hp })) }) }; });
