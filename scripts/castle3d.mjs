// npm run castle3d: plays whole campaigns of the castle with 3D fights, by scripted players, and prints (or with --write, writes) BALANCE-CASTLE3D.md.
//   --n=48 campaigns a line, --styles=sensible,same, --odds fits src/castle3d/odds.js, --tune=foe.hit.1:300 tries numbers of src/castle3d/data.js,
//   --fight=FIGHTPATH:value tries numbers of src/fight3d/data.js, --bot=think uses the slower player who looks ahead
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { fork } from 'node:child_process';
import * as S from '../src/castle3d/sim.js';
import { CASTLE } from '../src/castle3d/data.js';
import { FIGHT } from '../src/fight3d/data.js';
import { applyTune } from '../src/tune.js';
import { playCampaign, STYLES } from '../src/castle3d/bots.js';
import { score, FIT } from '../src/castle3d/odds.js';
import { setupFor, spotsFor } from '../src/castle3d/missions.js';
import { create } from '../src/fight3d/rules.js';
import { playFight as playOut } from '../src/fight3d/players.js';

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, has = (k) => process.argv.includes(`--${k}`), N = +arg('n', 48), D = S.campaignData(applyTune(CASTLE, arg('tune', null))), BOT = arg('bot', 'quick');
for (const t of (arg('fight', '') || '').split(',').filter(Boolean)) { const [p, v] = t.split(':'), k = p.split('.'), o = k.slice(0, -1).reduce((a, q) => a[q], FIGHT); if (o[k.at(-1)] === undefined) throw new Error(p); o[k.at(-1)] = isNaN(+v) ? v : +v; }
const pct = (x) => `${Math.round(100 * x)}%`, avg = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
const trial = (s, ids, o, seed) => { const st = setupFor({ ...o, n: ids.length, seed }), at = spotsFor(st, ids.map((id) => !!FIGHT.classes[S.byId(s, id).discipline].front)), f = create({ ...st, mine: ids.map((id, i) => ({ ...S.squadUnit(D, s, id, ids), x: at[i][0], y: at[i][1] })) }); playOut(f, BOT); return f; };
const JOBS = {
  campaign(seed, style) {
    const reps = []; const s = playCampaign(D, seed, style, { fight: BOT, seen(f) { const h = f.units.filter((u) => u.side === 'hero'), e = f.units.filter((u) => u.side === 'foe'); reps.at(-1)?.done || 0; seen = { hp: avg(h.map((u) => u.max)), foe: avg(e.filter((u) => !u.boss).map((u) => u.max)), foes: e.length, turnsFoe: f.stats.foeTurns, side: f.stats.side + f.stats.back }; }, report(r) { reps.push({ kind: r.kind, job: r.job, side: r.enemy, won: r.won, turns: r.turns, clock: r.clock, beaten: r.beaten, ...seen, rows: r.rows.map((x) => ({ id: x.id, cls: S.byId(s0, x.id).discipline, lv: x.level[0], lv2: x.level[1], uses: x.uses, acts: x.acts, kills: x.kills, dmg: x.damage, spree: x.spree, down: x.down, left: x.left / x.max })) }); }, watch(x) { s0 = x; }, before(x) { s0 = x; }, final(x) { s0 = x; } });
    const F = S.fighters(s); return { won: s.over.won, why: s.over.why, count: s.count, reps, lv: F.map((p) => p.lv ?? 1).sort((a, b) => b - a), used: F.filter((p) => p.fights > 0).length };
  },
  // samples for the odds: at every mission, five random squads of those at home are played on it; then the campaign goes on
  odds(seed) {
    const out = [], rnd = (() => { let x = seed * 9301 + 7; return () => (x = (x * 16807) % 2147483647) / 2147483647; })(); const one = (s, l, n, o, i) => { const ids = [...l].sort(() => rnd() - 0.5).slice(0, n).map((p) => p.id); out.push({ job: o.job, side: o.side, n, by: o.by.hit, avg: avg(ids.map((id) => S.rate(D, s, S.byId(s, id)))), won: +(trial(s, ids, o, seed * 50 + i).over === 'won') }); };
    playCampaign(D, seed, 'sensible', { on(o, s) { if (o.do !== 'send') return; const m = s.missions.find((x) => x.n === o.m), l = S.fighters(s).filter((p) => !(p.hurt > 0)); for (let i = 0; i < 6; i++) one(s, l, i < 4 ? 4 : 1 + Math.floor(rnd() * 3), { job: m.job, side: m.enemy, map: m.map, flip: m.flip, lv: S.levelOn(D, m.opens), by: S.strengthOf(D, m.opens, m.hard, m.job) }, i); },
      final(s) { const l = S.defenders(D, s); for (let i = 0; i < 8; i++) one(s, l, Math.min(4, l.length), { job: 'boss', side: D.castle.final.lord.enemy, map: 0, flip: false, lv: S.levelOn(D, 730), by: S.finalStrength(D, s, 'lord') }, 10 + i); } }); return out;
  },
}; let s0, seen = {};
if (process.send) process.on('message', ({ id, fn, args }) => process.send({ id, out: JOBS[fn](...args) }));
else {
  const pool = cpus().map(() => fork(process.argv[1], process.argv.slice(2))); let seq = 0; const wait = new Map(); for (const w of pool) w.on('message', ({ id, out }) => { wait.get(id)(out); wait.delete(id); });
  const all = (fn, list) => Promise.all(list.map((args) => new Promise((ok) => { const id = seq++; wait.set(id, ok); pool[id % pool.length].send({ id, fn, args }); }))), seeds = Array.from({ length: N }, (_, i) => i + 1);
  if (has('odds')) {
    const X = (await all('odds', seeds.map((x) => [x + 1000]))).flat(), jobs = ['camps', 'rescue', 'kills', 'boss'], sides = Object.keys(FIGHT.sides);
    const cols = ['base', 'rating', 'by', 'c1', 'c2', 'c3', ...jobs.slice(1).map((k) => `j:${k}`), ...sides.map((k) => `s:${k}`)], row = (x) => cols.map((c) => (c === 'base' ? 1 : c === 'rating' ? (x.avg - 88) / 40 : c === 'by' ? (x.by - 100) / 40 : c[0] === 'c' ? +(x.n === +c[1]) : c[0] === 'j' ? +(x.job === c.slice(2)) : +(x.side === c.slice(2)))), A = X.map(row), K0 = cols.length; let w = cols.map(() => 0);
    for (let it = 0; it < 30; it++) { const H = cols.map((_, a) => cols.map((_, b) => (a === b ? (cols[a][1] === ':' ? 2 : 0.05) : 0))), g = w.map((v, a) => -v * H[a][a]); A.forEach((v, n) => { const q = 1 / (1 + Math.exp(-v.reduce((s, y, a) => s + y * w[a], 0))), k = q * (1 - q) + 1e-6; for (let a = 0; a < K0; a++) if (v[a]) { g[a] += v[a] * (X[n].won - q); for (let b = 0; b < K0; b++) H[a][b] += k * v[a] * v[b]; } });
      for (let a = 0; a < K0; a++) for (let b = a + 1; b < K0; b++) { const f = H[b][a] / H[a][a]; for (let c = a; c < K0; c++) H[b][c] -= f * H[a][c]; g[b] -= f * g[a]; } const d = Array(K0).fill(0); for (let a = K0 - 1; a >= 0; a--) d[a] = (g[a] - H[a].reduce((s, y, b) => (b > a ? s + y * d[b] : s), 0)) / H[a][a]; w = w.map((v, a) => v + d[a]); }
    const W = Object.fromEntries(cols.map((c, a) => [c, w[a]])), r = (x) => +x.toFixed(3), P = { base: r(W.base), rating: r(W.rating / 40), by: r(W.by / 40), count: { 1: r(W.c1), 2: r(W.c2), 3: r(W.c3), 4: 0 }, job: { camps: 0, ...Object.fromEntries(jobs.slice(1).map((k) => [k, r(W[`j:${k}`])])) }, side: Object.fromEntries(sides.map((k) => [k, r(W[`s:${k}`])])) };
    console.log(`${X.length} fights.\nexport const FIT = ${JSON.stringify(P)};`); for (const k of Object.keys(FIT)) delete FIT[k]; Object.assign(FIT, P); const B = {}; for (const x of X) { const c = 1 / (1 + Math.exp(-score(x.avg, x.n, x.job, x.side, { hit: x.by }))); for (const k of [`all ${Math.min(4, Math.floor(c * 5))}`, `${x.job} n${x.n}`]) (B[k] ??= []).push([c, x.won]); } for (const k of Object.keys(B).sort()) console.log(k, `said ${pct(avg(B[k].map((x) => x[0])))}, won ${pct(avg(B[k].map((x) => x[1])))} (${B[k].length})`);
  } else {
    const O = [], say = (t) => { O.push(t); console.log(t); }; let first = null; say(`# The castle with 3D fights, measured\n\nWritten by \`npm run castle3d -- --write\`: ${N} campaigns a line, fights played by a scripted player (${BOT}).\n\n| Who plays | Campaigns won | Missions won | Rescue | Kill count | Reinforcements | Gate | Warlord | Missed | Downs a fight |\n|---|---|---|---|---|---|---|---|---|---|`);
    for (const st of arg('styles', Object.keys(STYLES).join()).split(',')) { const r = await all('campaign', seeds.map((x) => [x, st])), R = r.flatMap((c) => c.reps), W = (f) => { const l = R.filter(f); return l.length ? pct(avg(l.map((x) => +x.won))) : '-'; }; first ??= r; say(`| ${st} | ${pct(avg(r.map((c) => +c.won)))} | ${W((x) => x.kind === 'mission')} | ${['rescue', 'kills', 'camps'].map((k) => W((x) => x.kind === 'mission' && x.job === k)).join(' | ')} | ${W((x) => x.kind === 'gate')} | ${W((x) => x.kind === 'lord')} | ${avg(r.map((c) => c.count.missed)).toFixed(1)} | ${avg(R.map((x) => x.rows.filter((y) => y.down).length)).toFixed(1)} |`); }
    const R = first.flatMap((c) => c.reps), M = (i) => first.map((c) => c.reps.filter((x) => x.kind === 'mission')[i]).filter(Boolean), late = first.flatMap((c) => c.reps.slice(-6)), top = (x) => { const k = x.rows.reduce((a, y) => a + y.kills, 0); return k ? Math.max(...x.rows.map((y) => y.kills)) / k : 0; };
    say(`\n## Along the campaign (${arg('styles', 'sensible').split(',')[0]})\n\n| Mission | Won | Your turns | Theirs | Enemies met | Your Health | Theirs | Level | Best fighter's share of kills | Downs two or more before their next turn |\n|---|---|---|---|---|---|---|---|---|---|`);
    const line = (n, l) => l.length && say(`| ${n} | ${pct(avg(l.map((x) => +x.won)))} | ${avg(l.map((x) => x.turns)).toFixed(1)} | ${avg(l.map((x) => x.turnsFoe)).toFixed(1)} | ${avg(l.map((x) => x.foes)).toFixed(1)} | ${avg(l.map((x) => x.hp)).toFixed(0)} | ${avg(l.map((x) => x.foe)).toFixed(0)} | ${avg(l.flatMap((x) => x.rows.map((y) => y.lv))).toFixed(1)} | ${pct(avg(l.map(top)))} | ${pct(avg(l.map((x) => +(Math.max(...x.rows.map((y) => y.spree)) >= 2))))} |`);
    for (let i = 0; i < 12; i++) line(i + 1, M(i)); line('The gate', R.filter((x) => x.kind === 'gate')); line('The Warlord', R.filter((x) => x.kind === 'lord')); say(`\nThe last six fights: one fighter downs two or more before their next turn in ${pct(avg(late.map((x) => +(Math.max(...x.rows.map((y) => y.spree)) >= 2))))}, three or more in ${pct(avg(late.map((x) => +(Math.max(...x.rows.map((y) => y.spree)) >= 3))))}.`);
    const reach4 = first.map((c) => { const k = c.reps.findIndex((x) => x.rows.some((y) => y.lv >= FIGHT.second)); return k < 0 ? 99 : k + 1; }); say(`Somebody of level ${FIGHT.second} is first in the squad in fight ${avg(reach4.filter((x) => x < 99)).toFixed(1)} on average.`);
    say(`\n## What each class uses\n\nUses in 10 turns. For the second ability, only turns of fighters who have it.\n\n| Class | Basic | First ability | Second ability | Damage a turn | Kills a fight |\n|---|---|---|---|---|---|`);
    for (const [k, c] of Object.entries(FIGHT.classes)) { const l = R.flatMap((x) => x.rows).filter((y) => y.cls === k), T = l.reduce((a, y) => a + y.acts, 0), T2 = l.filter((y) => y.lv >= FIGHT.second), t2 = T2.reduce((a, y) => a + y.acts, 0), u = (id, q, t) => (10 * q.reduce((a, y) => a + (y.uses[id] ?? 0), 0)) / Math.max(1, t); say(`| ${c.name} | ${FIGHT.skills[c.basic].name} ${u(c.basic, l, T).toFixed(1)} | ${FIGHT.skills[c.first].name} ${u(c.first, l, T).toFixed(1)} | ${FIGHT.skills[c.second].name} ${u(c.second, T2, t2).toFixed(1)} | ${(l.reduce((a, y) => a + y.dmg, 0) / Math.max(1, T)).toFixed(0)} | ${avg(l.map((y) => y.kills)).toFixed(1)} |`); }
    if (has('write')) { writeFileSync('BALANCE-CASTLE3D.md', O.join('\n') + '\n'); console.log('written'); }
  }
  for (const w of pool) w.kill();
}
