// What every action, signature and matchup is worth: thousands of fights between random squads with random sheets and a year's
// enemy, then the win rate with each thing less the win rate without it (same class or gift). node scripts/worth.mjs [fights] [salt]
import { readFileSync } from 'node:fs';
import { ERA8 as D } from '../src/dynasty/era8.js';
import { newEra } from '../src/dynasty/sim.js';
import { fighters, gifts } from '../src/dynasty/people.js';
import { identityFoes, realBattle, freePlace, isReaction } from '../src/dynasty/kit.js';
import { dealGrowth, dealKit, dealGift, rollSigns } from '../src/dynasty/library.js';
import { pick, shuffle, rand } from '../src/dynasty/rng.js';

const N = +(process.argv[2] ?? 6000) || 6000, salt = +process.argv[3] || 1, r = { rng: salt * 7717 }, ids = Object.keys(D.real.identities), A = D.combat.abilities;
const act = {}, sign = {}, base = {}, ident = {}, by = {};
const add = (o, k, m) => { const x = (o[k] ??= { n: 0, w: 0 }); x.n++; x.w += m; };
export function randomSheet(s, p) {
  delete p.gifted; dealGift(D, s, p); p.known = dealKit(D, s, p.discipline);
  for (let i = 0; i < 2; i++) p.known.push(dealGrowth(D, s, p)[i]);
  const reg = shuffle(s, [...p.known.filter((k) => !isReaction(D, k)), ...p.gifted]), order = [];
  for (const k of reg) if (order.length < 3 && !(A[k].slot && order.some((x) => A[x].slot))) order.push(k);
  p.order = order.filter((k) => !A[k].slot).concat(order.filter((k) => A[k].slot)); p.react = p.known.filter((k) => isReaction(D, k)).slice(0, 3); p.fresh = []; p.signs = rollSigns(D, s, gifts(p), pick(s, ['common', 'rare', 'epic']));
}
if (process.argv[1].endsWith('worth.mjs')) {
for (let i = 0; i < N; i++) {
  if (i % 40 === 0) globalThis.era = newEra(D, salt * 1000 + i);
  const s = globalThis.era; s.year = 3 + Math.floor(rand(r) * 5); const n = 2 + Math.floor(rand(r) * 5), id = pick(r, ids.filter((x) => x !== 'swarm' || n > 2));
  s.sizes[s.year] = n; s.foes = identityFoes(D, s, id, n);
  const squad = shuffle(r, fighters(s)).slice(0, n), plan = [];
  for (const p of squad) { randomSheet(r, p); plan.push({ id: p.id, at: freePlace(D, p, plan.map((u) => u.at)), order: p.order, react: p.react }); }
  const rep = realBattle(D, s, plan, { log: false }), m = rep.win ? 100 : 0;
  add(ident, id, m); add(by, n, m);
  for (const p of squad) {
    const g = gifts(p)[0]; add(base, p.discipline, m); add(base, g, m); add(base, 'any', m);
    for (const k of new Set([...p.order, ...p.react])) { add(act, k, m); add(act, `${id}:${k}`, m); }
    add(base, `${id}:any`, m); add(base, `${id}:${p.discipline}`, m); add(base, `${id}:${g}`, m);
    for (const x of p.signs) add(sign, x, m);
  }
}
if (process.argv[4] === 'raw') { console.log(JSON.stringify([act, sign, base, ident, by])); process.exit(); }
if (process.argv[4] === 'merge') { [act, sign, base, ident, by].forEach((o) => { for (const k in o) delete o[k]; }); for (const f of process.argv.slice(5)) JSON.parse(readFileSync(f)).forEach((o, i) => { for (const [k, x] of Object.entries(o)) { const y = ([act, sign, base, ident, by][i][k] ??= { n: 0, w: 0 }); y.n += x.n; y.w += x.w; } }); }
const pc = (x) => (x ? x.w / x.n : 0), home = (k) => (A[k].cls === 'any' ? 'any' : A[k].cls);
const lift = (k, id) => { const pre = id ? `${id}:` : '', x = act[pre + k], b = base[pre + home(k)]; return x ? pc(x) - (b.w - x.w) / (b.n - x.n) : 0; };
const list = (o) => o.sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v.toFixed(0)}`).join(', ');
console.log('win% by enemy:', Object.entries(ident).map(([k, x]) => `${k} ${pc(x).toFixed(0)}`).join(', '), '| by size', Object.entries(by).map(([k, x]) => `${k} ${pc(x).toFixed(0)}`).join(', '));
for (const c of [...Object.keys(D.combat.classes), 'any', 'fire', 'frost', 'storm', 'light']) console.log(`${c} (${pc(base[c]).toFixed(0)}):`, list(Object.keys(A).filter((k) => A[k].cls === c && act[k]).map((k) => [k, lift(k)])));
console.log('signatures:', list(Object.entries(sign).map(([k, x]) => [k, pc(x) - (base[D.combat.signs[k].gift ?? 'any'].w - x.w) / (base[D.combat.signs[k].gift ?? 'any'].n - x.n)])));
for (const id of ids) console.log(`${id} best:`, list(Object.keys(A).filter((k) => act[`${id}:${k}`]?.n > N / 250).map((k) => [k, lift(k, id)]).sort((a, b) => b[1] - a[1]).slice(0, 14)), '| classes', list(Object.keys(D.combat.classes).map((c) => [c, pc(base[`${id}:${c}`]) - pc(base[`${id}:any`])])));
}
