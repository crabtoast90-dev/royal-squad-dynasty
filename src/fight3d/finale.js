// The Rogue's killing Finish, after the eyes: a painted scene in black, bone and crimson, put together from cut-outs so that exactly the
// enemies she has brought down this turn stand behind her. One line crosses them all, a silence, and they come apart. If it wins the fight,
// the last thing on the screen is a poster of her. All of it is painted art moved about, on its own canvas over the board.
import { FINALE as N } from './data.js';

const W = 1920, H = 1080, clamp = (x) => Math.max(0, Math.min(1, x)), out = (x) => 1 - (1 - clamp(x)) ** 3, INK = '#050304';

export class Finale {
  constructor(e, base, low) { this.e = e; this.base = `${base}fight3d/finale/`; this.low = low; e.innerHTML = '<canvas></canvas><div class="won"><b></b><span></span></div>'; this.c = e.firstChild; this.g = this.c.getContext('2d', { alpha: false }); this.words = e.lastChild; this.art = {}; this.on = false; }
  // fetched and unpacked while the fight goes on, so nothing waits for it; what has not arrived is simply not shown
  load(names) { return Promise.all(names.map((n) => this.art[n] ? this.art[n].wait : (() => { const i = new Image(), a = (this.art[n] = { ok: false, img: i }); i.src = `${this.base}${n}.webp`; return (a.wait = i.decode().then(() => { a.ok = true; }, () => { delete this.art[n]; })); })())); }
  has(...names) { return names.every((n) => this.art[n]?.ok); }

  start(who, kinds, { full = true } = {}) {
    if (!this.has('ground', who, ...new Set(kinds.slice(-N.most)))) return false; this.on = true; this.part = 'ink'; this.t = 0; this.full = full; this.who = who; this.long = full ? N.full : N.short; this.cut = N.line + (full ? N.hold : N.hold * 0.45);
    const l = kinds.slice(-N.most).reverse(), n = l.length; this.aside = n === 1 ? N.lone : 0; // the newest in the middle, the others to its left and right
    this.foes = l.map((k, i) => { const side = i === 0 ? 0 : (i % 2 ? -1 : 1) * Math.ceil(i / 2), far = Math.abs(side); return { k, far, x: W / 2 + 1.25 * this.aside + side * N.apart * (n > 3 ? 0.82 : 1) + (n % 2 ? 0 : N.apart / 2), h: N.tall[k] * (1 - 0.09 * far), r: Math.random() }; }).sort((a, b) => b.far - a.far);
    this.bits = []; this.words.className = 'won'; this.e.classList.add('on'); this.size(); this.draw(); return true;
  }
  poster(who, name) {
    const a = `poster-${who.slice(-1)}`; if (!this.has(a)) return false; this.on = true; this.part = 'poster'; this.t = 0; this.pic = a; this.long = N.poster; this.words.querySelector('b').textContent = N.words[Math.floor(Math.random() * N.words.length)]; this.words.querySelector('span').textContent = name; this.words.className = 'won'; this.e.classList.add('on'); this.size(); this.draw(); return true;
  }
  end() { this.on = false; this.e.classList.remove('on'); this.words.className = 'won'; }
  size() { const d = Math.min(devicePixelRatio || 1, this.low ? 1 : 1.5), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } }
  step(dt) {
    if (!this.on) return; this.t += dt; if (this.part === 'ink' && this.t >= this.cut && !this.bits.length) this.loose();
    for (const b of this.bits) { b.vx *= Math.exp(-dt * 1.5); b.vy = b.vy * Math.exp(-dt * 1.5) + 260 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; }
  }
  line(x) { return N.height + (x - W / 2) * N.tilt; }
  loose() { const r = () => Math.random() * 2 - 1; for (let i = 0; i < N.petals * (this.low ? 0.6 : 1); i++) { const f = this.foes[i % this.foes.length], x = f.x + r() * 190; this.bits.push({ x, y: this.line(x) + r() * 40, vx: 120 + r() * 620, vy: -160 + r() * 420, a: r() * 3, w: r() * 7, s: 6 + 30 * Math.random() ** 3, c: ['#8d1020', '#c0202c', '#050304', '#efdcc0'][i % 9 < 4 ? 0 : i % 9 < 6 ? 1 : i % 9 < 8 ? 2 : 3] }); } }

  // the picture is 1920 by 1080; a wide or an upright screen shows as much of its middle as fits, always up to the edges
  draw() {
    if (!this.on) return; this.size(); const g = this.g, cw = this.c.width, ch = this.c.height, up = cw / ch < 1, k = up ? Math.max(ch / H * 0.70, cw / 1250) : Math.max(cw / W, ch / H), t = this.t; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = INK; g.fillRect(0, 0, cw, ch);
    const view = (z, dx = 0, dy = 0) => g.setTransform(k * z, 0, 0, k * z, cw / 2 - (W / 2 + dx) * k * z, (up ? ch * 0.60 : ch / 2) - (H / 2 + dy) * k * z);
    if (this.part === 'poster') {
      const z = 1.10 - 0.07 * out(t / 1.2) - 0.004 * t, s = Math.max(cw / W, ch / H) * z, w = W * s, x = up ? Math.min(0, cw * 0.5 - w * 0.70) : (cw - w) / 2; g.drawImage(this.art[this.pic].img, x, (ch - H * s) / 2, w, H * s); this.white(clamp(1 - t / 0.22)); if (t > 0.10) this.words.className = 'won in'; return;
    }
    const push = out(t / this.long), gone = clamp((t - this.cut) / (this.long - this.cut)), shake = t > N.line ? Math.max(0, 1 - (t - N.line) / 0.25) * 10 * Math.sin(t * 90) : 0;
    view(1.02 + 0.04 * push, 0, shake); const G = this.art.ground.img; g.drawImage(G, -60, -40, W + 120, H + 80);
    // a dull red breath behind them, so that black shapes read on black
    const glow = g.createRadialGradient(W / 2, 520, 60, W / 2, 520, 980); glow.addColorStop(0, 'rgba(120,10,26,.55)'); glow.addColorStop(0.55, 'rgba(70,4,16,.30)'); glow.addColorStop(1, 'rgba(20,0,4,0)'); g.fillStyle = glow; g.fillRect(-300, -200, W + 600, 960);
    view(1.0 + 0.05 * push, 0, shake); for (const f of this.foes) this.foe(f, t);
    this.slash(t);
    // she comes to a stop in front of it all: in from the left in the first moment, with two pale copies behind her
    const A = this.art[this.who].img, w = N.hero, h = w * A.height / A.width, come = 1 - out(t / 0.16); view(1.0 + 0.09 * push, 0, shake);
    for (const [o, q] of come > 0.02 ? [[1.7, 0.22], [1.3, 0.45], [1, 1]] : [[1, 1]]) { g.globalAlpha = q; g.drawImage(A, W / 2 - this.aside - w / 2 - come * 900 * o, H - 34 - h, w, h); } g.globalAlpha = 1;
    for (const b of this.bits) { const c = Math.cos(b.a), s = Math.sin(b.a); g.save(); g.transform(c, s, -s, c, b.x, b.y); g.fillStyle = b.c; g.globalAlpha = 1 - gone * gone * 0.6; g.beginPath(); g.moveTo(-b.s, 0); g.quadraticCurveTo(0, -b.s * 0.75, b.s, 0); g.quadraticCurveTo(b.s * 0.1, b.s * 0.35, -b.s, 0); g.fill(); g.restore(); }
    // the instant the line crosses, everything is turned inside out
    if (t >= N.line && t < N.line + N.flash) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, cw, ch); g.globalCompositeOperation = 'color-burn'; g.fillStyle = '#b9ab9c'; g.fillRect(0, 0, cw, ch); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#fbeed8'; g.fillRect(0, 0, cw, ch); g.globalCompositeOperation = 'source-over'; }
    this.white(clamp((t - (this.long - 0.09)) / 0.09));
  }
  white(a) { if (a <= 0) return; const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a; g.fillStyle = '#f7ead6'; g.fillRect(0, 0, this.c.width, this.c.height); g.globalAlpha = 1; }
  foe(f, t) {
    const g = this.g, A = this.art[f.k].img, w = f.h * A.width / A.height, x = f.x - w / 2, y = N.feet - f.h - (f.k === 'wick' ? 24 : 0) - 26 * f.far, d = clamp((t - this.cut - 0.05 * (f.x / W)) / (this.long - this.cut)); // one after another, along the line
    if (d <= 0) { g.drawImage(A, x, y, w, f.h); return; }
    const e = d ** 1.5, fade = 1 - clamp((d - 0.62) / 0.38);
    for (const up of [1, -1]) { g.save(); g.translate(up * (46 * clamp(d * 7) + 300 * e), up > 0 ? -14 * clamp(d * 7) - 70 * e : 10 * clamp(d * 7) + 130 * e); g.beginPath(); const a = this.line(-400), b = this.line(W + 400), edge = up > 0 ? -600 : H + 600; g.moveTo(-400, a); g.lineTo(W + 400, b); g.lineTo(W + 400, edge); g.lineTo(-400, edge); g.clip(); g.globalAlpha = fade; if (up > 0) { g.translate(f.x, y + f.h / 2); g.rotate(0.16 * e); g.translate(-f.x, -y - f.h / 2); } g.drawImage(A, x, y, w, f.h); g.restore(); }
  }
  slash(t) {
    const g = this.g, q = clamp((t - N.line) / N.draw), k = t < this.cut ? 1 : 1 - clamp((t - this.cut) / 0.40); if (q <= 0 || k <= 0) return; const x1 = -200 + (W + 400) * q; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    const run = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-200, this.line(-200)); g.lineTo(x1, this.line(x1)); g.stroke(); }; for (const [w, a] of [[74, 0.10], [44, 0.16], [22, 0.34]]) run(w * (0.6 + 0.4 * k), `rgba(230,20,40,${a * k})`);
    for (const f of this.foes) if (x1 > f.x) { const y = this.line(f.x), s = k * (f.k === 'warlord' ? 1.5 : 1), G = g.createRadialGradient(f.x, y, 0, f.x, y, 150 * s); G.addColorStop(0, `rgba(255,70,60,${0.85 * k})`); G.addColorStop(1, 'rgba(160,0,20,0)'); g.fillStyle = G; g.fillRect(f.x - 160, y - 160, 320, 320); g.fillStyle = `rgba(255,240,230,${k})`; g.beginPath(); g.moveTo(f.x + 46 * s, y - 120 * s); g.lineTo(f.x + 7, y + 5); g.lineTo(f.x - 40 * s, y + 110 * s); g.lineTo(f.x - 7, y - 5); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(255,246,238,${k})`; g.beginPath(); const m = (x) => 7 * Math.sin(Math.PI * clamp((x + 200) / (x1 + 200 || 1))) ** 0.5 + 1; g.moveTo(-200, this.line(-200)); for (let x = -120; x < x1; x += 80) g.lineTo(x, this.line(x) - m(x) * (0.8 + 0.3 * Math.sin(x * 0.05))); g.lineTo(x1, this.line(x1)); for (let x = x1 - 40; x > -160; x -= 80) g.lineTo(x, this.line(x) + m(x)); g.fill(); g.restore();
  }
}
