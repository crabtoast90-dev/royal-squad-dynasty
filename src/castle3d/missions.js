// The castle's missions as 3D fights: which board, who stands on it, what still arrives, and the words for it. The boards and the numbers are
// src/fight3d/data.js. Pure.
import { FIGHT as F, BOARDS } from '../fight3d/data.js';
export { F as G };
const KIND = { w: 'wick', t: 'toller', W: 'warlord' }, JOBS = { rescue: 'Rescue', kills: 'Kill count', camps: 'Reinforcements', boss: 'The Warlord' };
const flipped = (rows) => rows.map((r) => [...r].reverse().join(''));
export function boardFor(job, side, n = 0, flip = false) {
  const l = BOARDS[job], raw = l[n % l.length], rows = flip ? flipped(raw) : raw, E = F.sides[side], J = F.jobs[job], foes = [], front = [], back = [], gates = [], cages = [], arrive = [];
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'F') front.push([x, y]); else if (c === 'B') back.push([x, y]); else if (c === 'C') gates.push([x, y]); else if (c === 'P') cages.push({ x, y }); else if (c === 'r') arrive.push([x, y]); else if (c === 'W') foes.push(['warlord', x, y]); else if (c >= '1' && c <= '8') { const k = KIND[E.cast[c - 1]]; if (k) foes.push([k, x, y, +c]); } }));
  foes.sort((a, b) => (a[3] ?? 0) - (b[3] ?? 0)); const map = rows.map((r) => r.replace(/[1-8FBCPrW]/g, '.'));
  return { job, side, name: job === 'boss' ? 'The Warlord' : E.name, title: JOBS[job], place: job === 'boss' ? 'siege' : E.place, hint: E.hint, map, foes: foes.map(([k, x, y]) => [k, x, y]), front, back, gates, cages, arrive, J };
}
// Everything the fight needs but your own fighters. by: { by, hit } in %. n: how many of you there are
export function setupFor({ job, side, map, flip, n = 4, lv, by, seed, captives = [] }) {
  const B = boardFor(job, side, map, flip), E = F.sides[side], J = B.J, need = job === 'kills' ? Math.max(3, Math.round(n * J.each)) : 0, foes = [...B.foes]; let k = 0; const waves = [];
  // fewer of you, fewer of them: one enemy less for each fighter short
  for (let i = n; i < 4 && foes.length > 3; i++) { const j = foes.map((f) => f[0]).lastIndexOf('wick'); if (j < 0) break; foes.splice(j, 1); }
  (J.waves ?? []).forEach((at, i) => { const l = []; for (let q = 0; q < Math.max(1, J.size - (4 - n > 1 ? 1 : 0)); q++) { const [x, y] = B.arrive[(i * J.size + q) % B.arrive.length]; l.push([KIND[E.send[k++ % E.send.length]], x, y]); } waves.push({ at: Math.round(at * (E.every ?? 1)), foes: l }); });
  return { job, side, name: B.name, title: B.title, place: B.place, hint: B.hint, goal: J.goal.replace('{n}', need), board: B.map, front: B.front, back: B.back, foes: foes.map(([a, x, y], i) => [a, x, y, 24 + ((i * 11) % 34)]), foe: { lv, by: by.by * (E.scale / 100), hit: by.hit * (E.scale / 100), armor: E.armor ?? 0, dodge: E.dodge ?? 0, pierce: !!E.pierce },
    send: [...E.send].map((c) => KIND[c]), gates: B.gates, first: J.first ?? 0, every: Math.round((J.every ?? 0) * (E.every ?? 1)), size: J.size, waves, limit: J.limit ?? 0, need, cages: B.cages.map((c, i) => ({ ...c, ref: captives[i]?.ref ?? null, name: captives[i]?.name ?? '' })), seed };
}
// Where a squad starts: the front line in front
export function spotsFor(B, fronts) { const f = [...B.front], b = [...B.back]; return fronts.map((x) => (x ? f.shift() ?? b.shift() : b.shift() ?? f.shift())); }
// Who is on the field, in words: '6 Wicks and a Toller'
export function lineup(job, side, map, flip, n = 4) {
  const S = setupFor({ job, side, map, flip, n, lv: 1, by: { by: 100, hit: 100 }, seed: 1 }), c = {}; for (const [k] of S.foes) c[k] = (c[k] ?? 0) + 1; const more = S.waves.reduce((a, w) => a + w.foes.length, 0);
  const say = Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, m]) => { const N = F.foes[k].name; return m === 1 ? (k === 'warlord' ? N : `a ${N}`) : `${m} ${N}s`; }).join(', ').replace(/, ([^,]*)$/, ' and $1'); return `${say}${more ? `, and ${more} more on their way` : S.gates.length ? `, and more through ${S.gates.length === 1 ? 'the burning gate' : `${S.gates.length} burning gates`}` : ''}`;
}
