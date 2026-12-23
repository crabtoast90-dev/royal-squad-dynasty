// Battle effects: the lab's existing slash, ring, burst, spark, bolt and number drawings (arena.html), on one canvas.
const lerp = (a, b, t) => a + (b - a) * t, out3 = (x) => 1 - Math.pow(1 - x, 3), in2 = (x) => x * x;
export function createFx(g, reduce) {
  const parts = [], fxs = [], pops = [];
  const add = (dur, draw) => fxs.push({ t: 0, dur, draw });
  const F = {
    spark(x, y, n, col, sp, life, grav) { n = Math.ceil(n * (reduce ? 0.2 : 0.45)); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (0.35 + Math.random() * 0.9); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: life * (0.5 + Math.random() * 0.8), s: 1.6 + Math.random() * 2, c: col, g: grav || 0 }); } },
    slash(cx, cy, r, dir, col) { const a0 = -2.2, a1 = 1; add(0.3, (p) => { const sw = out3(Math.min(1, p * 2.4)), fade = 1 - in2(Math.max(0, (p - 0.35) / 0.65)), e = lerp(a0, a1, sw); g.translate(cx, cy); g.scale(dir, 1); g.globalAlpha = fade; g.fillStyle = col; g.beginPath(); g.arc(0, 0, r, a0, e); g.arc(Math.cos((a0 + e) / 2) * r * 0.22, Math.sin((a0 + e) / 2) * r * 0.22, r * 0.86, e, a0, true); g.closePath(); g.fill(); }); },
    ring(x, y, r0, r1, col, dur, w) { add(dur, (p) => { g.globalAlpha = 1 - p; g.strokeStyle = col; g.lineWidth = w * (1 - p) + 1; g.beginPath(); g.arc(x, y, lerp(r0, r1, out3(p)), 0, 6.283); g.stroke(); }); },
    burst(x, y, col, n, len) { const rays = Array.from({ length: n }, () => [Math.random() * 6.283, 0.5 + Math.random() * 0.7]); add(0.2, (p) => { g.globalAlpha = 1 - p; g.strokeStyle = col; g.lineCap = 'round'; for (const [a, k] of rays) { const r0 = 7 + p * 20, r1 = r0 + len * k * (1 - p * 0.5); g.lineWidth = 4.5 * (1 - p) + 1; g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.stroke(); } }); },
    bolt(x, y, col, core) { parts.push({ x, y, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, l: 0, m: 0.28, s: 6, c: col, g: 0, dot: 1 }); for (const [r, c, a] of [[17, col, 0.4], [10, col, 1], [5, core, 1]]) { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); } g.globalAlpha = 1; },
    dust(x, y) { if (reduce) return; for (let i = 0; i < 2; i++) parts.push({ x: x + (Math.random() - 0.5) * 14, y: y - 2, vx: (Math.random() - 0.5) * 30, vy: -14 - Math.random() * 16, l: 0, m: 0.45, s: 5 + Math.random() * 3, c: '#cbbf95', g: 0, dot: 1, flat: 1 }); },
    pop(x, y, text, col, size) { pops.push({ x, y, text, col, size, t: 0 }); },
    draw(dt, base) {
      g.globalCompositeOperation = 'lighter';
      for (let i = fxs.length - 1; i >= 0; i--) { const f = fxs[i]; f.t += dt; const p = Math.min(1, f.t / f.dur); g.save(); f.draw(p); g.restore(); if (p >= 1) fxs.splice(i, 1); }
      for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.l += dt; if (q.l >= q.m) { parts.splice(i, 1); continue; } q.vy += q.g * dt; q.vx *= 1 - 1.6 * dt; q.vy *= 1 - 1.6 * dt; q.x += q.vx * dt; q.y += q.vy * dt; const a = 1 - q.l / q.m;
        g.globalCompositeOperation = q.flat ? 'source-over' : 'lighter'; g.globalAlpha = q.flat ? a * 0.35 : a; g.fillStyle = g.strokeStyle = q.c; if (q.dot) { g.beginPath(); g.arc(q.x, q.y, q.s * (0.4 + a * 0.6), 0, 6.283); g.fill(); } else { g.lineWidth = q.s * a + 0.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * 0.035, q.y - q.vy * 0.035); g.stroke(); } }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.textAlign = 'center'; g.lineJoin = 'round';
      for (let i = pops.length - 1; i >= 0; i--) { const q = pops[i]; q.t += dt; const p = q.t / 0.62; if (p >= 1) { pops.splice(i, 1); continue; } const s = p < 0.16 ? lerp(0.3, 1.25, p / 0.16) : p < 0.3 ? lerp(1.25, 1, (p - 0.16) / 0.14) : 1, y = q.y - 30 * out3(Math.min(1, p * 3)) - (p > 0.3 ? (p - 0.3) * 50 : 0);
        g.save(); g.translate(q.x, y); g.rotate(-0.1); g.scale(s, s); g.globalAlpha = p > 0.75 ? (1 - p) * 4 : 1; g.font = `italic 800 ${q.size}px "Barlow Condensed","Arial Narrow",sans-serif`; g.lineWidth = q.size * 0.22; g.strokeStyle = '#0A0C24'; g.strokeText(q.text, 0, 0); g.fillStyle = q.col; g.fillText(q.text, 0, 0); g.restore(); }
      g.globalAlpha = 1;
    },
    clear() { parts.length = fxs.length = pops.length = 0; },
  };
  return F;
}
