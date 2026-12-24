// Draws the battlefield: the painting, the units (sprites or plain tokens), their bars and points, bolts, numbers.
import { createFx } from './fx.js';
import { art, animOf, frameAt, drawFrame, bossOf } from './art.js';
import { PLAY } from '../combat/playback.js';

const LAYOUT = {   // places for the blue side; red mirrors them. The height follows the screen. sprite: field pixels per art pixel
  wide: { w: 1440, minH: 700, maxH: 900, front: 480, back: 215, boss: 170, plate: 1.8, pic: 2.3, top: 326, foot: 66, lean: [40, 0, -40], sprite: 2, font: 22, strike: 112, tags: 'side' },
  tall: { w: 900, minH: 780, maxH: 1040, front: 318, back: 108, boss: 96, plate: 1.1, pic: 1.45, top: 330, foot: 72, lean: [0, 0, 0], sprite: 2, font: 26, strike: 96, tags: 'top', near: 0.3 },
};
export function createField(canvas) {
  const g = canvas.getContext('2d'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, fx = createFx(g, reduce);
  const css = (v) => getComputedStyle(canvas.closest('.fight')).getPropertyValue(v).trim();   // the battle's own colours (theme.css beside this file)
  const C = Object.fromEntries(['ink', 'blue', 'red', 'text', 'good', 'regular', 'reaction', 'burn', 'mark', 'magic', 'holy', 'accent', 'track'].map((k) => [k, css(`--color-${k}`)]));
  const scratch = document.createElement('canvas'), sg = scratch.getContext('2d');
  let L = { ...LAYOUT.wide, h: 850, lanes: [326, 555, 784] }, K = 1, shake = 0, clock = 0;
  const bolts = [], shows = [], cam = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1 };
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const B = w / h < 1.25 ? LAYOUT.tall : LAYOUT.wide, H0 = Math.min(B.maxH, Math.max(B.minH, (B.w * h) / w)), last = H0 - B.foot;
    L = { ...B, h: H0, lanes: [B.top, (B.top + last) / 2, last] };
    K = Math.min(w / L.w, h / L.h) * 2;                       // always drawn at double size, so the pixels stay even on any screen
    const W = Math.round(L.w * K), H = Math.round(L.h * K); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  }
  const home = (u) => { const lane = u.slot % 3, x = (u.slot < 3 ? L.front : L.back) + L.lean[lane] + (u.boss ? L.boss : 0); return [u.side ? L.w - x : x, L.lanes[lane]]; };
  const BOSS = 1.6;                                         // the boss is drawn this much larger
  const px = (u) => Math.max(1, Math.round(L.sprite * K * (u?.boss ? BOSS : u?.huge ? 1.3 : 1)));
  const sheet = (u) => art.sheets[u.boss ? bossOf(u.cls) : u.cls];
  const tall = (u) => ((sheet(u)?.[0].stand ?? 74) * px(u)) / K;
  const chest = (u) => [u.x, u.y - tall(u) * 0.5];
  const dir = (u) => (u.side ? -1 : 1);

  function anim(u) {
    if (!u.alive) return ['defeat', u.t];
    if (u.st === 'attack') return [animOf(sheet(u)?.[0], u.k), u.t, u.hit, u.total];
    if (u.st === 'flinch') return ['flinch', u.t];
    return ['idle', clock + u.seat * 310];
  }
  // one frame of an effect strip, on the same pixel grid as the units
  function strip(name, i, x, y, size, flip, turn = 0) {
    const e = art.fx[name]; if (!e || i < 0 || i >= e.frames) return; const k = Math.max(1, Math.round(px() * size));
    g.save(); g.setTransform(1, 0, 0, 1, Math.round(x * K), Math.round(y * K)); if (flip) g.scale(-1, 1); if (turn) g.rotate(turn); g.imageSmoothingEnabled = false;
    g.drawImage(e.im, i * e.size, 0, e.size, e.size, -(e.size >> 1) * k, -e.foot * k, e.size * k, e.size * k); g.restore();
  }
  // the camera is a CSS move of the finished picture, so it costs nothing to draw
  function camera(dt) {
    const p = 1 - Math.exp(-dt / PLAY.camera.ease); for (const k of ['x', 'y', 'z']) cam[k] += (cam['t' + k] - cam[k]) * p;
    const w = canvas.clientWidth, h = canvas.clientHeight, s = Math.min(w / L.w, h / L.h), z = Math.max(1, cam.z), at = (v, full, inner) => Math.min(0, Math.max(full - z * full, full / 2 - z * ((full - inner * s) / 2 + v * s)));
    canvas.style.transform = z < 1.002 ? '' : `translate(${at(cam.x, w, L.w).toFixed(1)}px, ${at(cam.y, h, L.h).toFixed(1)}px) scale(${z.toFixed(4)})`;
  }
  function arrow(x, y, a, size, col) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(size, size); g.globalAlpha = 0.35; g.fillStyle = col; g.fillRect(-120, -3, 90, 6); g.globalAlpha = 1;
    for (const [c, w] of [[C.ink, 9], [C.text, 4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-40, 0); g.lineTo(14, 0); g.moveTo(-40, 0); g.lineTo(-50, -8); g.moveTo(-40, 0); g.lineTo(-50, 8); g.stroke(); }
    g.fillStyle = col; g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(26, 0); g.lineTo(8, -9); g.lineTo(8, 9); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  function text(t, x, y, size, col, align = 'center', weight = 700) {
    g.font = `${weight} ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    g.lineWidth = size * 0.24; g.strokeStyle = C.ink; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y);
  }
  function token(G, u, x, y, k) {     // the plain unit: a labelled shield in the team colour
    const h = 140 * k, w = 100 * k, lean = u.st === 'attack' ? dir(u) * (u.t < u.hit ? -0.12 : 0.2) : u.st === 'flinch' ? -dir(u) * 0.16 : 0;
    G.save(); G.translate(x, y); if (!u.alive) { G.translate(0, -24 * k); G.rotate(dir(u) * 1.45); } else G.rotate(lean);
    G.beginPath(); G.moveTo(-w / 2, -h); G.lineTo(w / 2, -h); G.lineTo(w / 2, -h * 0.38); G.quadraticCurveTo(w / 2, -h * 0.1, 0, 0); G.quadraticCurveTo(-w / 2, -h * 0.1, -w / 2, -h * 0.38); G.closePath();
    G.fillStyle = u.side ? C.red : C.blue; G.fill(); G.lineWidth = 5 * k; G.strokeStyle = C.ink; G.stroke();
    G.fillStyle = C.text; G.textAlign = 'center'; G.font = `800 ${52 * k}px "Barlow Condensed", sans-serif`; G.fillText(u.short[0], 0, -h * 0.5);
    G.font = `700 ${23 * k}px "Barlow Condensed", sans-serif`; G.fillText(u.short, 0, -h * 0.27); G.restore();
  }
  function body(u, plain) {
    const s = sheet(u)?.[u.side], sprite = s && !plain;
    const put = (G, X, Y) => (sprite ? drawFrame(G, s, frameAt(s, ...anim(u)), X, Y, px(u), u.side) : token(G, u, X, Y, K));
    if (u.flash > 0.05) {
      const R = Math.ceil((u.boss ? 300 : u.huge ? 250 : 190) * K); if (scratch.width !== R * 2) scratch.width = scratch.height = R * 2;
      sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, R * 2, R * 2); put(sg, R, R * 1.7); sg.globalCompositeOperation = 'source-atop'; sg.globalAlpha = u.flash * 0.8; sg.fillStyle = C.text; sg.fillRect(0, 0, R * 2, R * 2); sg.globalAlpha = 1;
      g.drawImage(scratch, Math.round(u.x * K) - R, Math.round(u.y * K) - Math.round(R * 1.7));
    } else put(g, u.x * K, u.y * K);
  }
  function plate(u, now, reacting) {          // name, health, points and conditions, under the feet
    const [hx, hy] = home(u), w = L.font * 5.6 * (u.boss ? L.plate : 1), x = Math.max(hx - w / 2, u.pic ? 10 + L.font * L.pic : 0), y = hy + 12, f = L.font, bh = f * 0.42;
    g.globalAlpha = u.alive ? 1 : 0.45;
    g.fillStyle = C.ink; g.globalAlpha *= 0.92; g.fillRect(x - 6, y - 5, w + 12, f * 2.3); g.globalAlpha = u.alive ? 1 : 0.45;
    if (now || reacting) { g.strokeStyle = reacting ? C.reaction : C.accent; g.lineWidth = reacting ? 5 : 3; g.strokeRect(x - 6, y - 5, w + 12, f * 2.3); }
    g.fillStyle = C.track; g.fillRect(x, y, w, bh); g.fillStyle = C.text; g.fillRect(x, y, w * u.ghost, bh); const low = u.alive && u.hp / u.max < 0.25; g.fillStyle = low ? C.burn : u.side ? C.red : C.blue; g.fillRect(x, y, w * Math.max(0, u.hp / u.max), bh); if (u.shield > 0) { g.fillStyle = C.holy; g.fillRect(x, y, w * Math.min(1, u.shield / u.max), bh * 0.42); }
    text(u.short, x, y + bh + f * 0.92, f, C.text, 'left'); text(String(u.hp), x + w, y + bh + f * 0.92, f, low ? C.burn : C.text, 'right');
    const s = f * 0.42, py = y + bh + f * 1.22;
    for (let i = 0; i < 3; i++) {
      const a = x + i * (s + 5); g.fillStyle = i < u.rp ? C.regular : C.track; g.fillRect(a, py, s, s);
      const b = x + w - s / 2 - i * (s + 6), m = py + s / 2, r = s * 0.62; g.fillStyle = 2 - i < u.xp ? C.reaction : C.track; g.beginPath(); g.moveTo(b, m - r); g.lineTo(b + r, m); g.lineTo(b, m + r); g.lineTo(b - r, m); g.fill();
    }
    if (u.pic?.naturalWidth) {               // their portrait: two of a class are two people
      const p = f * L.pic, m = u.pic, c = m.naturalWidth * 0.56; g.drawImage(m, (m.naturalWidth - c) / 2, m.naturalHeight * 0.04, c, c, x - 6 - p, y - 5, p, p);
      g.strokeStyle = reacting ? C.reaction : now ? C.accent : C.blue; g.lineWidth = 3; g.strokeRect(x - 6 - p + 1.5, y - 3.5, p - 3, p - 3);
    }
    g.globalAlpha = 1;
  }
  function tags(u) {
    if (!u.alive) return; const l = [];
    if (u.channel) l.push([u.channel === 'done' ? 'Busy this round' : 'Channeling', C.holy]); if (u.frozen) l.push(['Ice Block', C.reaction]); if (u.immune) l.push(['Immune', C.holy]); if (u.stealth) l.push(['Stealth', C.text]);
    if (u.iced) l.push(['Frozen', C.reaction]); if (u.slowed) l.push(['Slowed', C.reaction]); if (u.shield > 0) l.push([`Shield ${u.shield}`, C.holy]);
    if (u.marked) l.push(['Marked', C.mark]); if (u.burn) l.push([`Burn ${u.burn}`, C.burn]); if (u.poison) l.push([`Poison ${u.poison}`, C.good]); if (u.stance) l.push([u.stance, u.stance === 'Exposed' ? C.mark : C.holy]); if (u.rage) l.push([`Enraged${u.rage > 1 ? ' x' + u.rage : ''}`, C.mark]); if (u.vengeance) l.push(['Double damage', C.mark]); if (u.bless) l.push(['Blessed', C.holy]);
    const z = L.font, d = dir(u);
    l.slice(0, 4).forEach(([t, c], i) => (L.tags === 'side' ? text(t, u.x - d * 54, u.y - tall(u) + 26 + i * z * 1.05, z, c, d > 0 ? 'right' : 'left') : text(t, u.x, u.y - 2 - i * z, z, c)));
  }
  return {
    fx, fit, home, chest, dir, tall,
    get layout() { return L; },
    colors: C,
    shake: (n) => { if (!reduce) shake = Math.max(shake, n); },
    effects: () => shows.map((s) => [s.name, s.a + Math.floor(s.t / s.ms)]),
    get zoom() { return cam.z; },
    // look at these units, no closer than z and never so close that one of them leaves the picture. No list: the whole field.
    look(list, z = 1, shift = 0) {
      if (reduce || !list?.length) return Object.assign(cam, { tx: L.w / 2, ty: L.h / 2, tz: 1 });
      const P = list.map(chest), X = P.map((p) => p[0]), Y = P.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
      Object.assign(cam, { tx: (x0 + x1) / 2, ty: (y0 + y1) / 2 + shift * L.h, tz: Math.max(1, Math.min(L.near ? 1 + (z - 1) * L.near : z, L.w / (x1 - x0 + (L.near ? 300 : 380)), L.h / (y1 - y0 + 420))) });
    },
    bolt: (from, to, ms, kind, big) => bolts.push({ from: [from.x + dir(from) * 60, from.y - tall(from) * 0.5], to: chest(to), t: 0, ms, kind, big }),
    // lightning: from the caster to the first target, then on from one to the next
    arc(from, list, ms) { let a = [from.x + dir(from) * 50, from.y - tall(from) * 0.6]; list.forEach((f, i) => { const b = chest(f); bolts.push({ from: a, to: b, t: -i * 45, ms: ms + 220 - i * 45, kind: 'storm' }); a = b; }); },
    // arrows shot up out of the picture, then down on every target
    sky(u, targets, ms) {
      const [x, y] = chest(u); for (let i = 0; i < 3; i++) bolts.push({ from: [x + dir(u) * 40, y - 50], to: [x + dir(u) * (240 + i * 60), -160], t: -i * 25, ms: ms * 0.45, kind: 'arrow' });
      for (const f of targets) { const [a, b] = chest(f); for (let i = 0; i < 5; i++) { const o = (i - 2) * 24; bolts.push({ from: [a + o - dir(u) * 130, b - 620], to: [a + o, b + 30 + (i % 2) * 22], t: -ms * 0.5 + (4 - i) * 14, ms: ms * 0.5, kind: 'arrow' }); } }
    },
    // an effect strip on a unit. frames: [first, end) to play only a part of it
    show(name, u, { size = 1, ms = 70, frames, dx = 0, flip = u.side } = {}) { const e = art.fx[name]; if (e) shows.push({ name, x: u.x + dx, y: name in { pillar: 1, holy: 1, quake: 1, ice: 1, heal: 1 } ? u.y + 6 : chest(u)[1], size, ms, a: frames?.[0] ?? 0, b: frames?.[1] ?? e.frames, t: 0, flip }); },
    clear: () => { bolts.length = shows.length = 0; fx.clear(); shake = 0; Object.assign(cam, { x: L.w / 2, y: L.h / 2, z: 1, tx: L.w / 2, ty: L.h / 2, tz: 1 }); },
    draw(units, { dt, plain, active, aim, reactor }) {
      clock += dt; camera(dt); const sec = dt / 1000;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = true;
      const jx = shake ? (Math.random() - 0.5) * 2 * shake : 0; shake *= Math.pow(0.001, sec); if (shake < 0.3) shake = 0;
      if (art.field) { const im0 = art.field, z = Math.max((L.w + 40) / im0.width, (L.h * 1.36) / im0.height), w = im0.width * z, h = im0.height * z, x = (L.w - w) / 2, y = (L.h - h) * 0.94; g.drawImage(im0, (x + jx) * K, y * K, w * K, h * K); }
      g.setTransform(K, 0, 0, K, jx * K, 0);
      const order = Object.values(units).sort((a, b) => a.alive - b.alive || a.y - b.y);
      for (const u of order) {
        const s = sheet(u)?.[u.side]; let x = u.x, y = u.y, w = 42;
        if (s && !plain && s.shadow) { const z = px(u) / K, [sx, sw, sy] = s.shadow[frameAt(s, ...anim(u))]; x += sx * z * dir(u); w = sw * z; y += sy * z; }
        g.globalAlpha = u.alive ? 0.42 : 0.25; g.fillStyle = C.ink; g.beginPath(); g.ellipse(x, y, w, w * 0.24, 0, 0, 6.283); g.fill();
        if ((u.id === active || u.id === reactor) && u.alive) { g.globalAlpha = 0.95; g.strokeStyle = u.id === reactor ? C.reaction : C.accent; g.lineWidth = 4; g.beginPath(); g.ellipse(u.x, u.y, 58, 16, 0, 0, 6.283); g.stroke(); }
      }
      g.globalAlpha = 1;
      for (const u of order) {
        g.setTransform(1, 0, 0, 1, jx * K, 0); g.globalAlpha = !u.alive ? 0.7 : u.stealth ? 0.45 : 1; body(u, plain); g.globalAlpha = 1; g.setTransform(K, 0, 0, K, jx * K, 0);
        if (u.frozen && u.alive) { g.globalAlpha = 0.72; strip('ice', 4, u.x, u.y + 6, 1.4, u.side); g.globalAlpha = 1; }
        if (u.immune && u.alive) { g.globalAlpha = 0.8; g.strokeStyle = C.holy; g.lineWidth = 5; g.beginPath(); g.ellipse(u.x, u.y - tall(u) / 2, 72, tall(u) * 0.62, 0, 0, 6.283); g.stroke(); g.globalAlpha = 1; }
      }
      for (let i = shows.length - 1; i >= 0; i--) { const s = shows[i], n = s.a + Math.floor(s.t / s.ms); s.t += dt; if (n >= s.b) { shows.splice(i, 1); continue; } strip(s.name, n, s.x, s.y, s.size, s.flip); }
      for (const u of order) plate(u, u.id === active, u.id === reactor);
      if (aim) for (const [a, b, c] of aim) { const [x0, y0] = chest(a), [x1, y1] = chest(b); if (a === b) { g.globalAlpha = 0.9; g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.arc(x1, y1, 26, 0, 6.283); g.stroke(); g.globalAlpha = 1; continue; } g.globalAlpha = 0.85; g.strokeStyle = c; g.lineWidth = 5; g.setLineDash([14, 10]); g.lineDashOffset = -clock / 18; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 70, x1, y1); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(x1, y1, 12, 0, 6.283); g.stroke(); g.globalAlpha = 1; }
      for (const u of order) tags(u);
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i]; b.t += dt; if (b.t < 0) continue; const p = Math.min(1, b.t / b.ms), a = Math.atan2(b.to[1] - b.from[1], b.to[0] - b.from[0]), x = b.from[0] + (b.to[0] - b.from[0]) * p, y = b.from[1] + (b.to[1] - b.from[1]) * p - Math.sin(p * 3.14) * 30;
        if (b.kind === 'arrow') arrow(x, y, a, b.big ? 1.6 : 1, b.big ? C.accent : C.text);
        else if (b.kind === 'knife') { g.save(); g.translate(x, y); g.rotate(a + b.t / 40); g.fillStyle = C.text; g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(20, 0); g.lineTo(-4, -7); g.lineTo(-4, 7); g.closePath(); g.fill(); g.stroke(); g.fillStyle = C.ink; g.fillRect(-20, -4, 16, 8); g.restore(); }
        else if (b.kind === 'ice') { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = C.reaction; g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(46, 0); g.lineTo(-14, -11); g.lineTo(-34, 0); g.lineTo(-14, 11); g.closePath(); g.fill(); g.stroke(); g.fillStyle = C.text; g.fillRect(-10, -2, 40, 4); g.restore(); }
        else if (b.kind === 'storm') { g.lineJoin = 'round'; const seed = Math.floor(b.t / 45), n = 9; for (const [col, lw] of [[C.ink, 15], [C.magic, 9], [C.text, 4]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(...b.from); for (let j = 1; j < n; j++) { const q = j / n, o = Math.sin(j * 12.9 + seed * 78.2) * 26; g.lineTo(b.from[0] + (b.to[0] - b.from[0]) * q + o * Math.sin(a), b.from[1] + (b.to[1] - b.from[1]) * q + o * Math.cos(a)); } g.lineTo(...b.to); g.stroke(); } }
        else strip('bolts', { fire: 0, arcane: 4, holy: 8 }[b.kind] + (Math.floor(b.t / 60) % 4), x, y, b.kind === 'arcane' ? 1 : 1.3, false, a);
        if (p >= 1) bolts.splice(i, 1);
      }
      fx.draw(sec);
    },
  };
}
