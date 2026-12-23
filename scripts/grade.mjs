// What the enemy's letter grade on the squad screen is built on (Brian, 2026-12-23: "maybe an average letter grade of the opposing
// squad"): for each year, the average Rating a squad needs to win half the time. Measured over whole eras, sensible and random picks.
// Prints the line for real.foes.grade in src/dynasty/era8.js, and how often squads one letter above or below it win.
//   node scripts/grade.mjs [eras]
import { ERA8 } from '../src/dynasty/era8.js';
import { newEra, choose } from '../src/dynasty/sim.js';
import { sensibleBot, randomBot } from '../src/dynasty/bots.js';
import { byId, letter } from '../src/dynasty/people.js';
import { worth } from '../src/dynasty/kit.js';

const N = +process.argv[2] || 400, rows = {};
for (let i = 1; i <= N * 2; i++) {
  const s = newEra(ERA8, 40000 + i, { quiet: true }), bot = i % 2 ? sensibleBot : randomBot; s.watch = false;
  while (!s.over) {
    const pick = bot(ERA8, s), y = s.year;
    if (s.pending.type === 'lineup') { const x = pick.reduce((a, u) => a + worth(ERA8, byId(s, u.id), s), 0) / s.pending.size; choose(ERA8, s, pick); (rows[y] ??= []).push([x, s.metrics.wins[y - 1] ? 1 : 0]); }
    else choose(ERA8, s, pick);
  }
}
const L = ERA8.ui.letters.rating, out = {};
for (const [y, list] of Object.entries(rows)) { // a plain logistic fit of winning on the average Rating
  const m = list.reduce((a, r) => a + r[0], 0) / list.length; let a = 0, b = 0.05;
  for (let k = 0; k < 60; k++) { let g0 = 0, g1 = 0, h0 = 0, h1 = 0, h2 = 0; for (const [x, w] of list) { const z = x - m, p = 1 / (1 + Math.exp(-(a + b * z))), v = p * (1 - p); g0 += w - p; g1 += (w - p) * z; h0 += v; h1 += v * z; h2 += v * z * z; } const d = h0 * h2 - h1 * h1; a += (h2 * g0 - h1 * g1) / d; b += (h0 * g1 - h1 * g0) / d; }
  out[y] = Math.round(m - a / b); const at = (d) => Math.round(100 / (1 + Math.exp(-b * d)));
  console.log(`year ${y}: ${out[y]} (${letter(L, out[y])}); squads average ${m.toFixed(0)}, win ${Math.round(100 * list.reduce((n, r) => n + r[1], 0) / list.length)}%. One letter (18 points) above it wins ${at(18)}%, one third ${at(6)}%, one third below ${at(-6)}%, one letter below ${at(-18)}%`);
}
console.log(`grade: ${JSON.stringify(out).replaceAll('"', '').replaceAll(':', ': ').replaceAll(',', ', ')}`);
