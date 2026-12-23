// "The best squad for a year is the same simple answer in at most one setup of three" (Brian's target for the depth pass).
// At each year's squad screen of a sensible player's eras: every squad they could send, in three shapes (each in their class's row; one,
// or two, in front), fought many times over. The simple answer is the strongest by Rating, one in front. It counts as the best when no
// other squad beats it by more than two points of win rate. Prints the share, by year and by enemy.
//   node scripts/squads.mjs [eras] [first seed] [--tune=...]
import { ERA8 } from '../src/dynasty/era8.js';
import { newEra, choose, lineupBlockers } from '../src/dynasty/sim.js';
import { sensibleBot, sensiblePlan } from '../src/dynasty/bots.js';
import { realBattle, worth } from '../src/dynasty/kit.js';
import { byId } from '../src/dynasty/people.js';
import { applyTune } from '../src/tune.js';

const F = ['F2', 'F1', 'F3'], B = ['B2', 'B1', 'B3'];
const combos = (l, n) => (n === 0 ? [[]] : l.length < n ? [] : [...combos(l.slice(1), n - 1).map((c) => [l[0], ...c]), ...combos(l.slice(1), n)]);
export function simplest(data, eras, from = 1) {
  const out = [];
  for (let i = from; i < from + eras; i++) {
    const s = newEra(data, i); s.watch = false;
    while (!s.over) {
      if (s.pending.type === 'lineup' && s.year > 1) {
        const q = s.pending, seed = s.foes.seed, R = (id) => worth(data, byId(s, id), s), lasts = (id) => ({ warrior: 3, paladin: 2.5, rogue: 1.5 })[byId(s, id).discipline] ?? 1;
        const rate = (plan, n, salt) => { let w = 0; for (let k = 0; k < n; k++) { s.foes.seed = salt + k * 7919; w += +realBattle(data, s, plan, { log: false }).win; } s.foes.seed = seed; return w / n; };
        const fits = (ids) => ids.every((id, k) => !lineupBlockers(s, ids.slice(0, k), id).length);
        let sets = []; for (let n = Math.min(q.size, q.available.length); n > 0 && !sets.length; n--) sets = combos(q.available, n).filter(fits);
        const sum = (ids) => ids.reduce((a, id) => a + R(id), 0), strong = [...sets].sort((a, b) => sum(b) - sum(a))[0];
        const shape = (ids, front) => { const base = sensiblePlan(data, s, ids), order = [...ids].sort((a, b) => lasts(b) - lasts(a) || R(b) - R(a)), up = Math.max(front, ids.length - 3); return front === 0 ? base : base.map((u) => { const k = order.indexOf(u.id); return { ...u, at: k < up ? F[k] : B[k - up] }; }); };
        const all = sets.flatMap((ids) => [0, 1, 2].filter((f) => f <= Math.min(3, ids.length)).map((f) => ({ ids, f, plan: shape(ids, f) }))), simple = shape(strong, 1);
        for (const c of all) c.w = rate(c.plan, 16, 101);
        const top = all.sort((a, b) => b.w - a.w).slice(0, 8); for (const c of top) c.w = rate(c.plan, 120, 500009);
        const mine = rate(simple, 120, 500009), best = Math.max(...top.map((c) => c.w), mine);
        out.push({ year: s.year, id: s.foes.id ?? 'boss', simple: mine, best, same: best - mine <= 0.02 });
      }
      choose(data, s, sensibleBot(data, s));
    }
  }
  return out;
}
if (process.argv[1].endsWith('squads.mjs')) {
  const tune = process.argv.find((a) => a.startsWith('--tune='))?.slice(7), l = simplest(applyTune(ERA8, tune), +process.argv[2] || 12, +process.argv[3] || 1), pc = (f) => `${Math.round((100 * l.filter(f).length) / l.length)}%`;
  const by = (k) => [...new Set(l.map((x) => x[k]))].sort().map((v) => { const g = l.filter((x) => x[k] === v); return `${v} ${Math.round((100 * g.filter((x) => x.same).length) / g.length)}%`; }).join(', '), avg = (k) => Math.round((100 * l.reduce((a, x) => a + x[k], 0)) / l.length);
  console.log(`${l.length} setups: the simple answer is the best in ${pc((x) => x.same)}. It wins ${avg('simple')}%, the best squad ${avg('best')}%. By enemy: ${by('id')}. By year: ${by('year')}`);
}
