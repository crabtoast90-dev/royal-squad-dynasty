// Draws the grid fight: the ground, the squares that light up, the fighters, and what happens to them, one blow at a time.
// It shows what the sim decided; it decides nothing. On a tall screen the board is turned, so your side is at the bottom.
import { createFx } from '../fight/fx.js';
import { art, animOf, frameAt, drawFrame } from '../fight/art.js';
import { MOVES, LEAD } from '../fight/moves.js';
import { sound } from '../fight/sound.js';
import { DIRS, campWorth } from './sim.js';

const Q = 120;                                              // a square is 120 units wide in here, whatever the screen
const HEAD = 0.95;                                          // room above the top row for heads
const MELEE = new Set(['one', 'arc', 'leap']);
// tell: what the page around the board needs to know: { level(e, unit) or level(null), focus(x, y) }
export function createBoard(canvas, G, UI, tell = {}) {
  let size = { w: 10, h: 8 };
  const g = canvas.getContext('2d'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, fx = createFx(g, reduce);
  const css = (v) => getComputedStyle(canvas).getPropertyValue(v).trim();
  const C = Object.fromEntries(['cloth', 'cloth-dark', 'wood', 'ink', 'blue', 'red', 'text', 'good', 'reaction', 'burn', 'mark', 'magic', 'holy', 'accent', 'track', 'move', 'start', 'danger', 'good-side', 'line-grid'].map((k) => [k, css(`--color-${k}`)]));
  const rock = [1, 2, 3, 4].map((n) => css(`--rock-${n}`)), moss = css('--rock-moss');
  let turned = false, T = 80, K = 1, W = 10, H = 8, ground = null, walls = [], clock = 0, shake = 0, rate = 1, field = '';
  const V = new Map(), shows = [], bolts = [];
  let posts = { camps: [], captives: [], due: [], until: 0, turn: 1 }; // the mission's squares as they stand on screen
  let turn = null; let steps = [], time = 0, after = null, lit = null, callout = null, banner = null;
  let marks = { cells: [], labels: [], lines: [], ring: null, target: null };

  // ---- where things are. Board squares to screen squares, and back
  const sc = (x, y) => (turned ? [y, size.w - 1 - x] : [x, y]);
  const unsc = (c, r) => (turned ? [size.w - 1 - r, c] : [c, r]);
  const mid = (x, y) => { const [c, r] = sc(x, y); return [(c + 0.5) * Q, (r + 0.5 + HEAD) * Q]; };
  const foot = (v) => { const [x, y] = mid(v.x, v.y); return [x + (v.ox ?? 0), y + Q * 0.3 + (v.oy ?? 0)]; };
  const sheet = (v) => art.sheets[v.boss ? `boss-${v.cls}` : v.cls]?.[v.side];
  const px = (v) => Math.max(1, Math.round((T * 1.14) / 84) + (v?.huge ? Math.max(1, Math.round(T * 0.45 / 84)) : 0));
  const tall = (v) => ((sheet(v)?.stand ?? 80) * px(v)) / K;
  const chest = (v) => { const [x, y] = foot(v); return [x, y - tall(v) * 0.5]; };
  const dirOf = (v) => v.look;                              // the drawing faces left or right only: 1 or -1
  const turnTo = (v, f) => { v.f = f; const [dx, dy] = DIRS[f], [a] = sc(0, 0), [b] = sc(dx, dy); if (b - a) v.look = Math.sign(b - a); };

  function fit(w, h, tallScreen) {                          // the space there is, in CSS pixels. On a tall screen a long map is as wide as the screen, and scrolls
    turned = tallScreen; W = turned ? size.h : size.w; H = turned ? size.w : size.h;
    const t = Math.floor(Math.min(w / W, tallScreen && H > 10 ? 99 : h / (H + HEAD + 0.08))), d = Math.min(3, devicePixelRatio || 1);
    T = Math.round(t * d); K = T / Q; const cw = T * W, ch = Math.round(T * (H + HEAD + 0.08));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; ground = null; }
    canvas.style.width = `${cw / d}px`; canvas.style.height = `${ch / d}px`;
    return { tile: t, turned };
  }
  function cellAt(clientX, clientY) {
    const r = canvas.getBoundingClientRect(), c = Math.floor(((clientX - r.left) / r.width) * W), row = Math.floor(((clientY - r.top) / r.height) * (H + HEAD + 0.08) - HEAD);
    if (c < 0 || c >= W || row < -1 || row >= H) return null; return unsc(c, Math.max(0, row));
  }
  // a square's middle on the page, for the check and for tooltips
  function pageXY(x, y) { const r = canvas.getBoundingClientRect(), [c, row] = sc(x, y); return [r.left + ((c + 0.5) / W) * r.width, r.top + ((row + 0.5 + HEAD) / (H + HEAD + 0.08)) * r.height]; }

  // ---- the ground: the fight's own painting, only its grass, on the sprites' pixel grid
  function makeGround() {
    const k = Math.max(1, Math.round((T * 1.14) / 84)), w = Math.ceil(canvas.width / k), h = Math.ceil(canvas.height / k), c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d', { willReadFrequently: true });
    const im = art.field, sy = im.height * 0.66, sh = im.height * 0.2, bands = Math.ceil(h / (w * (sh / im.width) * 1.7)); const bh = Math.ceil(h / bands);
    const soft = Math.round(bh * 0.45), strip = document.createElement('canvas'), y = strip.getContext('2d'); strip.width = w; strip.height = bh + soft; // each strip fades into the one above, so no line shows where they meet
    for (let i = 0; i < bands; i++) { y.globalCompositeOperation = 'copy'; y.setTransform(i % 2 ? -1 : 1, 0, 0, 1, i % 2 ? w : 0, 0); y.drawImage(im, im.width * 0.1, sy, im.width * 0.62, sh, 0, 0, w, bh + soft); y.setTransform(1, 0, 0, 1, 0, 0);
      if (i) { y.globalCompositeOperation = 'destination-in'; const fade = y.createLinearGradient(0, 0, 0, soft); fade.addColorStop(0, 'transparent'); fade.addColorStop(1, C.ink); y.fillStyle = fade; y.fillRect(0, 0, w, bh + soft); } q.drawImage(strip, 0, i ? i * bh - soft : 0); }
    const d = q.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) for (let j = 0; j < 3; j++) a[i + j] = Math.round((a[i + j] * 0.86) / 14) * 14; q.putImageData(d, 0, 0);
    const o = document.createElement('canvas'); o.width = canvas.width; o.height = canvas.height; const z = o.getContext('2d'); z.imageSmoothingEnabled = false; z.drawImage(c, 0, 0, w * k, h * k);
    // the squares: every other one a touch darker, a thin line around each
    for (let r = 0; r < H; r++) for (let cc = 0; cc < W; cc++) { const x = cc * T, y = Math.round((r + HEAD) * T); if ((r + cc) % 2) { z.globalAlpha = 0.1; z.fillStyle = C.ink; z.fillRect(x, y, T, T); } z.globalAlpha = 1; z.strokeStyle = C['line-grid']; z.lineWidth = Math.max(1, T / 70); z.strokeRect(x + 0.5, y + 0.5, T, T); }
    const top = z.createLinearGradient(0, 0, 0, HEAD * T); z.globalAlpha = 0.75; top.addColorStop(0, C.ink); top.addColorStop(1, 'transparent'); z.fillStyle = top; z.fillRect(0, 0, canvas.width, HEAD * T); z.globalAlpha = 1;
    for (const [x, y] of walls) drawRock(z, x, y, k);
    ground = o;
  }
  function drawRock(z, bx, by, k) {                         // a boulder on the pixel grid: four stones, lit from the top left
    const n = Math.round(T / k), [c, r] = sc(bx, by), ox = c * T, oy = Math.round((r + HEAD) * T), seed = bx * 7 + by * 13, bump = (i) => Math.sin(i * 1.7 + seed) * 0.05 + Math.sin(i * 3.1 + seed * 2) * 0.03;
    for (let y = -Math.round(n * 0.3); y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n - 0.5, v = y / n - 0.42, an = Math.atan2(v, u), rad = Math.hypot(u / 0.46, v / 0.5), edge = 1 + bump(an * 2) * 2.2; if (rad > edge) continue;
      const crack = Math.abs(u * 0.9 - v * 0.5 + 0.06 + bump(v * 14) * 0.5) < 0.014 && v > -0.3, light = -u * 0.9 - v * 1.3 + Math.sin((x + seed) * 0.55) * Math.sin((y - seed) * 0.48) * 0.16;
      const tone = rad > edge - 0.09 || crack ? 0 : light > 0.42 ? 3 : light > 0.02 ? 2 : 1; z.fillStyle = tone && v < -0.22 && Math.sin(x * 0.35 + seed) + Math.sin(y * 0.6 + x * 0.2) + ((x * 7 + y * 5) % 5) * 0.2 > 0.5 ? moss : rock[tone]; z.fillRect(ox + x * k, oy + y * k, k, k);
    }
  }

  // ---- drawing one fighter
  function anim(v) { if (!v.alive) return ['defeat', v.t]; if (v.st === 'attack') return [animOf(sheet(v), v.k), v.t, v.hit, v.total]; if (v.st === 'flinch') return ['flinch', v.t]; return ['idle', clock + v.seat * 310]; }
  const scratch = document.createElement('canvas'), sg = scratch.getContext('2d');
  function body(v) {
    const s = sheet(v); if (!s) return; const [x, y] = foot(v), n = frameAt(s, ...anim(v)), k = px(v), hop = (v.hop ?? 0) * 12;
    const X = x * K, Y = (y - hop) * K;
    if (v.flash > 0.05 || v.grey) {
      const R = Math.ceil(T * (v.huge ? 1.9 : 1.4)); if (scratch.width !== R * 2) scratch.width = scratch.height = R * 2; sg.globalCompositeOperation = 'source-over'; sg.globalAlpha = 1; sg.clearRect(0, 0, R * 2, R * 2); drawFrame(sg, s, n, R, R * 1.6, k, v.look < 0);
      sg.globalCompositeOperation = 'source-atop'; sg.globalAlpha = v.flash > 0.05 ? v.flash * 0.85 : 0.5; sg.fillStyle = v.flash > 0.05 ? C.text : C.ink; sg.fillRect(0, 0, R * 2, R * 2); g.drawImage(scratch, Math.round(X) - R, Math.round(Y) - Math.round(R * 1.6));
    } else drawFrame(g, s, n, X, Y, k, v.look < 0);
  }
  function text(t, x, y, size, col, align = 'center') { g.font = `800 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = size * 0.26; g.strokeStyle = C.ink; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }
  function plate(v) {                                       // health, under the feet, and which way they face
    if (!v.alive) return; const [x, y] = mid(v.x, v.y), w = Q * 0.74, y0 = y + Q * 0.36, bh = 11, col = v.side ? C.red : C.blue;
    g.fillStyle = C.ink; g.fillRect(x - w / 2 - 3, y0 - 3, w + 6, bh + 6); g.fillStyle = C.track; g.fillRect(x - w / 2, y0, w, bh); g.fillStyle = C.text; g.fillRect(x - w / 2, y0, w * v.ghost, bh); g.fillStyle = col; g.fillRect(x - w / 2, y0, w * (v.hp / v.max), bh);
    const cut = marks.cuts?.[v.id]; if (cut) { const a = Math.max(0, v.hp - cut), p = 0.55 + 0.45 * Math.sin(clock / 130); g.globalAlpha = p; g.fillStyle = C.accent; g.fillRect(x - w / 2 + (w * a) / v.max, y0, (w * (v.hp - a)) / v.max, bh); g.globalAlpha = 1; }
    text(String(v.hp), x + w / 2 + 2, y0 + 6, 25, v.hp / v.max < 0.3 ? C.burn : C.text, 'right');
    if (v.lv) { const n = String(v.lv), b = n.length > 1 ? 40 : 30, bx = x - w / 2 - 12; g.fillStyle = C.ink; g.fillRect(bx - 3, y0 - 12, b, 30); g.fillStyle = v.sent ? C['line-grid'] : C.track; g.fillRect(bx, y0 - 9, b - 6, 24); text(n, bx + (b - 6) / 2, y0 + 12, 25, v.side ? C.text : C.accent); }
    if (v.stun) text('Stunned', x, y - Q * 0.52, 24, C.accent);
  }
  function arrowHead(v) {                                   // a chevron on the edge of the square they face
    if (!v.alive || v.hop) return; const [x, y] = mid(v.x, v.y), [dx, dy] = DIRS[v.f], [a, b] = sc(0, 0), [c, d] = sc(dx, dy), ang = Math.atan2(d - b, c - a);
    const up = Math.sin(ang) < -0.5; g.save(); g.translate(up ? x + Q * 0.38 : x + Math.cos(ang) * Q * 0.43, up ? y + Q * 0.06 : y + Math.sin(ang) * Q * 0.47); // pointing up it stands beside its owner, not on a face
     g.rotate(ang); g.beginPath(); g.moveTo(13, 0); g.lineTo(-7, -17); g.lineTo(-1, 0); g.lineTo(-7, 17); g.closePath(); g.lineWidth = 7; g.strokeStyle = C.ink; g.lineJoin = 'round'; g.stroke(); g.fillStyle = v.side ? C.red : C.blue; g.fill(); g.lineWidth = 2; g.strokeStyle = C.text; g.stroke(); g.restore();
  }
  function strip(s) { const e = art.fx[s.name], n = s.a + Math.floor(s.t / s.ms); if (!e || n >= s.b) return false; const k = Math.max(1, Math.round(((T * 1.14) / 84) * s.size)); g.save(); g.setTransform(1, 0, 0, 1, Math.round(s.x * K), Math.round(s.y * K)); if (s.flip) g.scale(-1, 1); g.imageSmoothingEnabled = false; g.drawImage(e.im, n * e.size, 0, e.size, e.size, -(e.size >> 1) * k, -e.foot * k, e.size * k, e.size * k); g.restore(); return true; }
  const show = (name, v, { size = 1, ms = 62, frames, flip = v.look < 0 } = {}) => { const e = art.fx[name]; if (e) shows.push({ name, x: foot(v)[0], y: name in { pillar: 1, holy: 1, quake: 1, ice: 1, heal: 1 } ? foot(v)[1] + 6 : chest(v)[1], size: size * 0.9, ms, a: frames?.[0] ?? 0, b: frames?.[1] ?? e.frames, t: 0, flip }); };
  function drawBolt(b) {
    const p = Math.min(1, b.t / b.ms), x = b.from[0] + (b.to[0] - b.from[0]) * p, y = b.from[1] + (b.to[1] - b.from[1]) * p - Math.sin(p * 3.14) * (b.kind === 'arrow' && !b.flat ? 26 : 0), a = Math.atan2(b.to[1] - b.from[1], b.to[0] - b.from[0]);
    if (b.kind !== 'arrow') { fx.bolt(x, y, b.kind === 'fire' ? C.burn : b.kind === 'holy' ? C.holy : C.magic, C.text); return; }
    const z = b.big ? 1.6 : 1.1; g.save(); g.translate(x, y); g.rotate(a); g.scale(z, z); g.globalAlpha = 0.4; g.fillStyle = b.big ? C.accent : C.text; g.fillRect(-110, -3, 80, 6); g.globalAlpha = 1;
    for (const [c, w] of [[C.ink, 9], [C.text, 4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-36, 0); g.lineTo(14, 0); g.stroke(); } g.fillStyle = b.big ? C.accent : C.text; g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(26, 0); g.lineTo(8, -9); g.lineTo(8, 9); g.closePath(); g.fill(); g.stroke(); g.restore();
  }

  // ---- the mission: camps, captives and where the next ones arrive
  const TENT = ['.......w........', '.......wrr......', '.......wrrr.....', '.......wr.......', '......dccd......', '.....dcccDd.....', '.....dccccDd....', '....dcccccDDd...', '...dccccccDDd...', '...dcccddcDDDd..', '..dcccdiidcDDd..', '..dcccdiidcDDDd.', '.dccccdiidccDDd.', '.dcccdiiiidcDDDd', 'dccccdiiiidcDDDd', 'dddddd....dddddd'];
  const FLAT = ['................', '................', '................', '................', '................', '................', '................', '.........w......', '........w.......', '.......w........', '.....ddwdd......', '...ddcccDDdd....', '..dccccDDccDd...', '.dcDDccccDDDcdd.', 'dccccDDcccccDDDd', '.dddddddddddddd.'];
  function pixels(rows, x, y, wide) { const k = wide / 16, at = { c: C.cloth, D: C['cloth-dark'], d: C.ink, i: C.ink, w: C.wood, r: C.accent }; rows.forEach((row, j) => { for (let i = 0; i < 16; i++) { const c = at[row[i]]; if (c) { g.fillStyle = c; g.fillRect(x - wide / 2 + i * k, y - wide + j * k, k + 0.6, k + 0.6); } } }); }
  function drawPosts() {
    for (const [x, y] of posts.due) { const [cx, cy] = mid(x, y), p = (clock / 700) % 1, b = 0.55 + 0.45 * Math.sin(clock / 180); square(x, y, C.danger, 0.22 + 0.16 * b, 7); g.globalAlpha = 1; for (const q of [0, 0.5]) { const z = (p + q) % 1, Y = cy - 34 + z * 40; g.globalAlpha = Math.sin(z * 3.14); g.beginPath(); g.moveTo(cx - 24, Y); g.lineTo(cx, Y + 18); g.lineTo(cx + 24, Y); g.lineWidth = 15; g.strokeStyle = C.ink; g.lineJoin = 'round'; g.stroke(); g.lineWidth = 8; g.strokeStyle = C.danger; g.stroke(); } g.globalAlpha = 1; }
    for (const c of posts.camps) { const [x, y] = mid(c.x, c.y); if (c.up) square(c.x, c.y, C.accent, 0.2 + 0.06 * Math.sin(clock / 300), 6); g.globalAlpha = c.up ? 1 : 0.7; pixels(c.up ? TENT : FLAT, x, y + Q * 0.42, Q * 0.92); g.globalAlpha = 1; if (c.up && G.xp.pot) { const n = `+${campWorth(G, c)} exp`; g.fillStyle = C.ink; g.fillRect(x - 58, y + Q * 0.18, 116, 34); text(n, x, y + Q * 0.18 + 26, 27, C.accent); } }
    for (const c of posts.captives) if (c.state === 'held') square(c.x, c.y, C.good, 0.22 + 0.08 * Math.sin(clock / 300), 6);
  }
  function drawCaptive(c) {                                 // someone behind bars
    if (c.state !== 'held') return; const [x, y] = mid(c.x, c.y), s = art.sheets[c.cls ?? 'priest']?.[0], k = px(); if (s) { g.setTransform(1, 0, 0, 1, 0, 0); drawFrame(g, s, frameAt(s, 'idle', clock), x * K, (y + Q * 0.3) * K, k, true); g.setTransform(K, 0, 0, K, 0, 0); }
    const top = y - Q * 0.62, bot = y + Q * 0.4; for (const [col, w] of [[C.ink, 11], [C.wood, 5]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (const i of [-2, -1, 0, 1, 2]) { g.moveTo(x + i * 23, top); g.lineTo(x + i * 23, bot); } g.moveTo(x - 52, top); g.lineTo(x + 52, top); g.moveTo(x - 52, bot); g.lineTo(x + 52, bot); g.stroke(); }
  }
  function countdown(c) { if (c.state !== 'held') return; const [x, y] = mid(c.x, c.y), top = y - Q * 0.62, n = posts.until - posts.turn + 1; text(n > 1 ? `${n} turns` : 'Last turn', x, top - 8, 28, n > 2 ? C.good : C.burn);
  }

  function square(x, y, col, alpha, inset = 5, edge = true) { const [c, r] = sc(x, y), X = c * Q + inset, Y = (r + HEAD) * Q + inset, s = Q - inset * 2; g.globalAlpha = alpha; g.fillStyle = col; g.fillRect(X, Y, s, s); if (edge) { g.globalAlpha = Math.min(1, alpha * 2.4); g.strokeStyle = col; g.lineWidth = 4; g.strokeRect(X + 2, Y + 2, s - 4, s - 4); } g.globalAlpha = 1; }
  function draw(dt) {
    if (!canvas.width || !art.field) return; if (field !== art.field) { field = art.field; ground = null; } if (!ground) makeGround();
    const sec = dt / 1000; clock += dt; const jx = shake ? (Math.random() - 0.5) * 2 * shake : 0; shake *= 0.001 ** sec; if (shake < 0.3) shake = 0;
    for (const v of V.values()) { v.t += dt; if (v.st !== 'idle' && v.t > (v.st === 'attack' ? v.total : 330)) { v.st = 'idle'; v.t = 0; } v.flash = Math.max(0, v.flash - dt / 170); v.fade = v.alive ? 1 : Math.max(0, Math.min(1, (1900 - v.t) / 500)); const to = v.hp / v.max; v.ghost += (to - v.ghost) * (1 - Math.exp(-dt / 220)); glide(v, dt); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(ground, jx * K, 0); g.setTransform(K, 0, 0, K, jx * K, 0);
    drawPosts();
    for (const m of marks.cells) square(m.x, m.y, C[m.col], m.a ?? 0.3, m.inset ?? 5, m.edge ?? true);
    for (const m of marks.cells) if (m.n) { const [c, r] = sc(m.x, m.y); text(m.n, (c + 0.16) * Q, (r + HEAD + 0.27) * Q, 27, C.text); }
    const order = [...V.values()].filter((v) => !v.off && v.fade > 0).sort((a, b) => a.alive - b.alive || foot(a)[1] - foot(b)[1]);
    for (const v of order) {
      const [x, y] = foot(v), w = v.huge ? 58 : 42, col = v.side ? C.red : C.blue; if (!v.alive && v.fade <= 0) continue; g.globalAlpha = (v.alive ? 0.5 : 0.25) * (v.fade ?? 1); g.fillStyle = C.ink; g.beginPath(); g.ellipse(x, y, w, w * 0.3, 0, 0, 6.283); g.fill();
      if (v.alive) { const me = marks.ring === v.id, hot = marks.target === v.id || marks.targets?.includes(v.id); g.globalAlpha = me || hot ? 1 : 0.85; g.strokeStyle = me ? C.accent : hot ? C.danger : col; g.lineWidth = me || hot ? 7 : 4; g.beginPath(); g.ellipse(x, y, w + 6 + (me || hot ? Math.sin(clock / 160) * 3 : 0), (w + 6) * 0.34, 0, 0, 6.283); g.stroke(); }
      g.globalAlpha = 1;
    }
    const paint = (v) => { g.setTransform(1, 0, 0, 1, jx * K, 0); g.globalAlpha = v.alive ? (v.pale ? 0.62 : 1) : 0.75 * (v.fade ?? 1); body(v); g.globalAlpha = 1; g.setTransform(K, 0, 0, K, jx * K, 0); };
    for (const c of posts.captives) drawCaptive(c);
    for (const v of order) if (v.alive && !v.hop) square(v.x, v.y, v.side ? C.red : C.blue, 0.24, 6); // whose square it is, also in a crowd
    if (!lit && over) { const i = order.findIndex((v) => v.alive && v.x === over[0] && v.y === over[1]); if (i >= 0) order.push(...order.splice(i, 1)); } // the one under the mouse stands in front
    for (const v of order) if (!lit?.includes(v.id)) paint(v);
    if (lit) { g.globalAlpha = 0.34; g.fillStyle = C.ink; g.fillRect(-20, 0, canvas.width / K + 40, canvas.height / K); g.globalAlpha = 1; for (const v of order) if (lit.includes(v.id)) paint(v); }
    for (const v of order) plate(v);
    for (const v of order) arrowHead(v); for (const c of posts.captives) countdown(c);
    for (const [a, b, col] of marks.lines) { const [x0, y0] = chest(V.get(a)), [x1, y1] = chest(V.get(b)); g.globalAlpha = 0.9; g.strokeStyle = C[col]; g.lineWidth = 6; g.setLineDash([16, 12]); g.lineDashOffset = -clock / 18; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 60, x1, y1); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    for (let i = shows.length - 1; i >= 0; i--) { const s = shows[i]; if (!strip(s)) shows.splice(i, 1); else s.t += dt; }
    for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.t += dt; if (b.t < 0) continue; if (b.t >= b.ms) { bolts.splice(i, 1); continue; } drawBolt(b); }
    fx.draw(Math.min(sec, 0.05));
    for (const l of marks.labels) { const v = V.get(l.id), [mx, y] = mid(v.x, v.y); g.font = '800 25px "Barlow Condensed", "Arial Narrow", sans-serif'; const w = Math.max(l.sub ? g.measureText(l.sub).width + 18 : 0, l.text.length * 19 + 16), x = Math.min(W * Q - w / 2 - 2, Math.max(w / 2 + 2, mx)); // inside their own square, so it is plain whose it is
      g.globalAlpha = 0.72; g.fillStyle = C.ink; g.fillRect(x - w / 2, y - 36, w, l.sub ? 68 : 46); g.globalAlpha = 1; text(l.text, x, y + 2, 42, C[l.col ?? 'accent']); if (l.sub) text(l.sub, x, y + 26, 25, C.text); }
    if (callout) { const v = V.get(callout.id), [x, y] = foot(v), half = 14 * callout.text.length * 0.5 + 20; text(callout.text, Math.min(W * Q - half, Math.max(half, x)), Math.max(34, y - tall(v) - 14), 34, v.side ? C.mark : C.text); }
    if (banner) { banner.t += dt; const p = banner.t / banner.ms, a = Math.min(1, p * 6, (1 - p) * 6), X = (W * Q) / 2, Y = ((H + HEAD) * Q) / 2; if (p >= 1) banner = null; else { g.globalAlpha = Math.max(0, a) * 0.86; g.fillStyle = C.ink; g.fillRect(-20, Y - 74, W * Q + 40, 124); g.fillStyle = C[banner.col]; g.fillRect(-20, Y - 78, W * Q + 40, 5); g.fillRect(-20, Y + 48, W * Q + 40, 5); g.globalAlpha = Math.max(0, a); text(banner.text, X + (1 - Math.min(1, p * 5)) * -60, Y + 14, 84, C[banner.col]); g.globalAlpha = 1; } }
  }

  // ---- playing what happened
  function glide(v, dt) {                                   // walking: a small hop from square to square
    if (!v.path) return; v.pt += dt; const n = v.path.length - 1, at = Math.min(n, v.pt / v.pms), i = Math.min(n - 1, Math.floor(at)), p = at - i, [a, b] = [v.path[i], v.path[i + 1]];
    v.x = a[0] + (b[0] - a[0]) * p; v.y = a[1] + (b[1] - a[1]) * p; v.hop = Math.sin(p * 3.14); const d = DIRS.findIndex(([x, y]) => x === Math.sign(b[0] - a[0]) && y === Math.sign(b[1] - a[1])); if (d >= 0 && d !== v.f) turnTo(v, d);
    if (v.last !== i) { v.last = i; const [x, y] = foot(v); fx.dust(x, y); } if (at >= n) { [v.x, v.y] = v.path[n]; v.path = null; v.hop = 0; }
  }
  const walk = (v, path, ms = UI.step) => { if (path.length < 2) return 0; Object.assign(v, { path, pt: 0, pms: ms, last: -1 }); return (path.length - 1) * ms; };
  const pan = (v) => (sc(v.x, v.y)[0] / W) * 2 - 1;
  const swing = (v, k, hit, total) => Object.assign(v, { st: 'attack', k, t: 0, hit, total });
  const pop = (v, t, col, size = 46, up = 0) => { const [x, y] = foot(v); const half = (t.length * size) / 5 + 12; fx.pop(Math.min(W * Q - half, Math.max(half, x)), Math.max(52, y - tall(v) * 0.75 - up), t, col, size); };
  const P = {
    side(e) { turn = e; posts.turn = e.turn; for (const v of V.values()) v.grey = false; banner = { text: e.side ? 'Enemy turn' : `Your turn ${e.turn}`, col: e.side ? 'mark' : 'accent', t: 0, ms: UI.side }; sound.play(e.side ? 'taiko' : 'bell', 0, 0.6); return UI.side * 0.8; },
    move(e) { const v = V.get(e.u); lit = null; if (e.quick) { tell.focus?.(...e.path.at(-1)); const ms = walk(v, e.path, UI.step); marching = Math.max(marching, time + ms + 60); return UI.march; } tell.focus?.(...e.path.at(-1)); return (v.side ? UI.think : 0) + (at(v.side ? UI.think : 0, () => walk(v, e.path)), (e.path.length - 1) * UI.step) + 60; },
    leap(e) { const v = V.get(e.u); show('smoke', v, { size: 0.9, ms: 50 }); sound.play('smoke', pan(v)); at(130, () => { [v.x, v.y] = e.to; show('smoke', v, { size: 0.7, ms: 45 }); }); return UI.leap; },
    done(e) { const v = V.get(e.u); if (e.quick) { at(Math.max(0, marching - time), () => turnTo(v, e.f)); return 0; } turnTo(v, e.f); lit = null; callout = null; if (!v.side) v.grey = true; return UI.gap; },
    shove(e) { const v = V.get(e.u); walk(v, e.path, 110); fx.spark(...chest(v), 14, C.text, 120, 0.4, 60); return 160; },
    again(e) { const v = V.get(e.u); lit = [v.id]; pop(v, 'Goes again', C.accent, 40, 40); sound.play('shimmer', pan(v)); return UI.gap + 200; },
    stunned(e) { const v = V.get(e.u); v.stun = false; lit = [v.id]; pop(v, 'Stunned: no turn', C.accent, 36); fx.spark(...chest(v), 26, C.accent, 150, 0.8, 60); sound.play('palm_strike', pan(v), 0.6); return UI.stunned; },
    over() { lit = null; return 500; },
    leave(e) { const v = V.get(e.u); lit = null; tell.focus?.(v.x, v.y); pop(v, v.side ? 'Got away' : 'Count made', v.side ? C.mark : C.good, 40, 40); show('smoke', v, { size: 0.9, ms: 50 }); sound.play(v.side ? 'smoke' : 'shimmer', pan(v)); at(v.path ? marching - time + 60 : 180, () => { v.alive = false; v.off = true; }); return v.side ? UI.gap : UI.arrive; },
    exp(e) { const v = V.get(e.u); pop(v, `+${e.n} exp`, C.holy, 32, 34); log.push(`${e.u}*${e.n}`); return UI.exp; },
    level(e) { const v = V.get(e.u); lit = [v.id]; v.lv = e.lv; v.max = e.max; v.hp = e.hp; const [x, y] = chest(v); fx.ring(x, y, 20, 120, C.accent, 0.6, 9); fx.spark(x, y, 60, C.accent, 240, 0.9, -160); sound.play('shimmer', pan(v)); sound.play('bell', pan(v), 0.7); tell.focus?.(v.x, v.y); tell.level?.(e, v); at(long(UI.level, 0.7), () => tell.level?.(null)); return long(UI.level, 0.7); },
    mark(e) { posts.due = e.at; sound.play('taiko', 0, 0.5); return UI.mark; },
    arrive(e) { posts.due = []; for (const u of e.units) { const v = add(u); v.t = 0; turnTo(v, u.f); show('smoke', v, { size: 0.9, ms: 50 }); pop(v, 'Arrives', C.mark, 32); } sound.play('smoke', 0); tell.focus?.(e.units[0].x, e.units[0].y); return UI.arrive; },
    camp(e) { const c = posts.camps[e.i], v = V.get(e.u); c.up = false; posts.due = e.due; const [x, y] = mid(c.x, c.y); fx.burst(x, y, C.accent, 22, 90); fx.spark(x, y, 70, C.burn, 300, 0.8, 300); pop(v, 'Camp broken', C.accent, 42, 60); if (e.each) for (const o of V.values()) if (!o.side && o.alive && !o.off && o !== v) pop(o, `+${e.each} exp`, C.accent, 32, 60); sound.play('impact', pan(v)); if (!reduce) shake = 8; return long(UI.arrive + 200, 0.7); },
    free(e) { const c = posts.captives[e.i], v = V.get(e.u); c.state = 'free'; const [x, y] = mid(c.x, c.y); fx.ring(x, y, 20, 130, C.good, 0.6, 9); fx.spark(x, y, 60, C.good, 240, 0.9, -160); pop(v, `${c.name ?? 'The captive'} is free`, C.good, 40, 60); sound.play('shimmer', pan(v)); return long(UI.arrive + 400, 0.7); },
    lost(e) { const c = posts.captives[e.i], [x, y] = mid(c.x, c.y); c.state = 'lost'; tell.focus?.(c.x, c.y); fx.pop(Math.min(W * Q - 150, Math.max(150, x)), y - 60, `${c.name ?? 'The captive'} is lost`, C.mark, 40); sound.play('knockout', 0, 0.7); return UI.arrive + 300; },
    hit(e) {
      const v = V.get(e.u), m = MOVES[e.look], ab = e.k && G.abilities[e.k], list = e.hits.map((h) => ({ ...h, v: V.get(h.to) })), heals = (e.heals ?? []).map((h) => ({ ...h, v: V.get(h.to) }));
      tell.focus?.(v.x, v.y); const wind = (e.again || e.back ? UI.windup * 0.7 : UI.windup) + (e.k ? 160 : 0), melee = e.k ? MELEE.has(ab.shape) : m.anim === 'attack' && !m.bolt, line = ab?.shape === 'line', fly = m.bolt || line ? UI.flight : melee ? 0 : UI.area, land = wind + fly, n = list.length + heals.filter((h) => h.amount).length, total = land + Math.max(0, n - 1) * UI.stagger + UI.recover;
      turnTo(v, e.f); lit = [v.id, ...list.map((h) => h.to), ...heals.map((h) => h.to)]; callout = { id: v.id, text: `${v.label}: ${e.note ?? ab?.name ?? (heals.length ? 'Heal' : G.classes[v.cls].basic)}` }; swing(v, e.look, wind, total); sound.play(m.snd[0], pan(v)); if (e.again) pop(v, 'x2', C.accent, 54, 20);
      if (e.k || m.charge) { const c = C[m.charge ?? 'accent'], [x, y] = chest(v); fx.ring(x, y, 96, 14, c, 0.42, 8); fx.spark(x, y - 20, 22, c, 100, 0.5, -120); }
      if (e.cells) for (const [x, y] of e.cells) glow.push({ x, y, t: 0, ms: total, col: heals.length ? 'holy' : v.side ? 'danger' : 'accent' });
      if (melee && list[0]) { const f = list[0].v, [x0, y0] = mid(v.x, v.y), [x1, y1] = mid(f.x, f.y); at(wind - 120, () => { v.ox = (x1 - x0) * 0.32; v.oy = (y1 - y0) * 0.32; }); at(land + 200, () => { v.ox = v.oy = 0; }); }
      at(wind, () => { sound.play(m.snd[1], pan(v)); const from = chest(v); if (line) { const [lx, ly] = mid(...e.cells.at(-1)); bolts.push({ from, to: [lx, ly - Q * 0.2], t: 0, ms: UI.flight + Math.max(0, list.length - 1) * UI.stagger, kind: 'arrow', big: true, flat: true }); } else if (m.bolt) for (const h of list) bolts.push({ from, to: chest(h.v), t: 0, ms: UI.flight, kind: m.bolt }); });
      if (!list.length && !heals.length) return total;
      list.forEach((h, i) => { const t = land + i * UI.stagger;
        at(Math.max(0, t - (LEAD[m.hit] ?? 0)), () => { if (!h.dodge) show(m.hit, h.v, { size: (m.size ?? 1) * (h.crit ? 1.3 : 1), flip: v.look < 0 }); });
        at(t, () => { const f = h.v, [x, y] = chest(f); log.push(`${v.id}>${f.id}:${h.amount}`);
          if (h.dodge) { pop(f, 'Dodged', C.text, 38); sound.play('swing', pan(f), 0.8); const s = v.look * 26; f.ox = s; at(time + 240, () => { f.ox = 0; }, true); return; }
          sound.play(m.snd[2], pan(f)); f.hp = h.left; f.flash = 1; f.st = 'flinch'; f.t = 0; if (h.stun) f.stun = true; if (!h.left) { f.alive = false; f.t = 0; sound.play('knockout', pan(f), 0.8); }
          pop(f, `${h.amount}${h.crit ? '!' : ''}`, h.crit ? C.accent : h.side === 'behind' ? C['good-side'] : C.text, h.crit || h.side === 'behind' ? 66 : h.side === 'side' ? 56 : 48); const why = h.plate ? 'Shield' : h.thick ? 'Too thick' : h.side === 'behind' ? 'From behind' : h.side === 'side' ? 'From the side' : h.crit ? 'Critical' : ''; if (why) pop(f, why, h.plate || h.thick ? C.mark : C.accent, 28, 40);
          if (h.note) pop(f, h.note, C.good, 34, 74); if (h.plate) { show('shield', f, { size: 0.9 }); sound.play('guard_block', pan(f)); } fx.burst(x, y, h.crit || h.side === 'behind' ? C.accent : C.text, h.crit ? 14 : 9, h.crit || h.side === 'behind' ? 62 : 38); fx.spark(x, y, h.crit ? 60 : 30, m.bolt === 'fire' || m.hit === 'pillar' ? C.burn : C.text, 280, 0.5, 300); if (h.crit) sound.play('impact', pan(f)); if (!reduce) shake = Math.max(shake, h.left ? (h.crit || m.big ? 6 : 3) : 9); }); });
      heals.filter((h) => h.amount).forEach((h, i) => at(land + (list.length + i) * UI.stagger, () => { h.v.hp = h.left; show('heal', h.v, { size: 1 }); pop(h.v, `+${h.amount}`, C.good, 48); sound.play(i ? 'shimmer' : 'bell', pan(h.v)); log.push(`${v.id}+${h.to}:${h.amount}`); }));
      return total;
    },
  };
  const glow = [], log = [];
  const at = (t, fn, abs = false) => { steps.push({ t: abs ? t : base + t, fn }); steps.sort((a, b) => a.t - b.t); };
  let over = null; const long = (ms, k) => ms * Math.max(1, rate * k); // read, not only seen: at 3x these are cut short less
  let base = 0, queue = [], marching = 0;
  function next() { if (!queue.length) { lit = null; callout = null; const fn = after; after = null; fn?.(); return; } base = time; if (!queue[0].quick && marching > time) { at(marching - time, next); return; } const e = queue.shift(); const len = P[e.t]?.(e) ?? 0; at(len, next); }
  // play these events, then call back
  function play(events, done) { if (after) throw new Error('already playing'); queue = events.map((e, i) => { const n = events[i + 1], b = events[i - 1], foe = V.get(e.u)?.side; return foe && ((e.t === 'move' && n?.t === 'done') || (e.t === 'done' && !(b?.t === 'hit' || b?.t === 'exp' || b?.t === 'level'))) ? { ...e, quick: true } : e; }); after = done; marching = 0; next(); } // enemies who only walk go together, not one after another
  function tick(dt) {
    const d = dt * (after ? rate : 1); time += d; for (let i = 0; steps.length && steps[0].t <= time && i < 500; i++) { const s = steps.shift(); s.fn(); }
    for (let i = glow.length - 1; i >= 0; i--) if ((glow[i].t += d) > glow[i].ms) glow.splice(i, 1);
    const keep = marks.cells; if (glow.length) marks = { ...marks, cells: [...keep, ...glow.map((q) => ({ x: q.x, y: q.y, col: q.col, a: 0.4 * (1 - q.t / q.ms) + 0.1 }))] }; draw(d); marks.cells = keep;
  }
  function load(f) {                                        // a new fight: everyone where the sim has them
    if (f.size.w !== size.w || f.size.h !== size.h) { size = f.size; W = turned ? size.h : size.w; H = turned ? size.w : size.h; canvas.width = 0; } setPosts(f); tell.level?.(null); V.clear(); shows.length = bolts.length = steps.length = glow.length = 0; turn = null; queue = []; after = null; lit = callout = banner = null; fx.clear(); ground = null; walls = []; f.walls.forEach((r, y) => r.forEach((w, x) => { if (w) walls.push([x, y]); })); marks = { cells: [], labels: [], lines: [], ring: null };
    f.units.forEach((u, i) => add(u, i));
  }
  function setPosts(f) { posts = { camps: f.camps.map((c) => ({ ...c })), captives: f.captives.map((c) => ({ ...c })), due: f.due.map((d) => [d.x, d.y]), until: f.until, turn: f.turn }; }
  function add(u, i = V.size) { const v = { id: u.id, side: u.side, cls: u.cls, label: u.label, max: u.max, hp: u.hp, ghost: u.hp / u.max, x: u.x, y: u.y, f: u.f, huge: u.huge, boss: u.boss, pale: u.pale, lv: u.lv, sent: u.sent, alive: u.alive, stun: u.stun, off: !!u.gone, look: u.side ? -1 : 1, st: 'idle', t: 0, seat: i, flash: 0, hop: 0, fade: 1 }; V.set(u.id, v); return v; }
  function sync(f) { setPosts(f); for (const u of f.units) { const v = V.get(u.id) ?? add(u); v.path = null; v.hop = 0; v.ox = v.oy = 0; Object.assign(v, { x: u.x, y: u.y, hp: u.hp, max: u.max, lv: u.lv, stun: u.stun, off: !!u.gone, grey: !u.side && u.done && !f.over }); if (v.f !== u.f) turnTo(v, u.f); if (v.alive !== u.alive) { v.alive = u.alive; v.t = 0; } } }
  return { fit, cellAt, pageXY, load, sync, play, tick, view: (id) => V.get(id), units: V, walk: (id, path) => walk(V.get(id), path, 70), turnTo: (id, f) => turnTo(V.get(id), f),
    set marks(m) { marks = { cells: [], labels: [], lines: [], ring: null, ...m }; }, get busy() { return !!after; }, get turn() { return turn; }, // whose turn is on screen, and which
    hover(c) { over = c; }, set rate(n) { rate = n; }, get rate() { return rate; }, log, get turned() { return turned; }, colors: C, get tile() { return T; } };
}
