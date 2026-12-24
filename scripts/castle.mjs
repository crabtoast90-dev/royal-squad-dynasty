// npm run castle: plays whole castle campaigns with scripted players and writes BALANCE-CASTLE.md.
//   --odds     plays many squads on real missions and prints the numbers for src/castle/odds.js
//   --n=40     campaigns a line. --quick: only the campaign table, printed. --tune=path:value,... tries numbers
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { fork } from 'node:child_process';
import * as S from '../src/castle/sim.js';
import { CASTLE } from '../src/castle/data.js';
import { applyTune } from '../src/tune.js';
import { playCampaign, playOn, spots, STYLES, manage, playFight } from '../src/castle/bots.js';
import { chance, score, FIT } from '../src/castle/odds.js';
import { newFight, missionFight } from '../src/grid/sim.js';
import { boardFor } from '../src/castle/missions.js';
import { GRID_UI } from '../src/grid/data.js';

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, has = (k) => process.argv.includes(`--${k}`), N = +arg('n', 40), D = S.campaignData(applyTune(CASTLE, arg('tune', null)));
const pct = (x) => `${Math.round(100 * x)}%`, avg = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
// one job for a worker: a function's name and its arguments
const JOBS = {
  // samples for the odds: at every mission of a campaign, four random squads of those at home are played on it, then the campaign goes on
  odds(seed) {
    const out = [], rnd = (() => { let x = seed * 9301 + 7; return () => (x = (x * 16807) % 2147483647) / 2147483647; })(), D2 = S.campaignData(applyTune(CASTLE, arg('tune', null)));
    playCampaign(D2, seed, 'sensible', { on(o, s) { if (o.do !== 'send') return; const m = s.missions.find((x) => x.n === o.m), l = S.fighters(s).filter((p) => !(p.hurt > 0));
      for (let i = 0; i < 5; i++) { const n = i ? 4 : 1 + Math.floor(rnd() * 4), ids = [...l].sort(() => rnd() - 0.5).slice(0, n).map((p) => p.id), by = S.strengthOf(D2, m.opens, m.hard, m.job); out.push({ job: m.job, side: m.enemy, n, by: by.by, avg: avg(ids.map((id) => S.rate(D2, s, S.byId(s, id)))), won: +(trial(D2, s, m, ids, m.seed + i, 'greedy').over === 'won') }); } },
      final(s) { const F = D2.castle.final.lord, l = S.defenders(D2, s); for (let i = 0; i < 12; i++) { const ids = [...l].sort(() => rnd() - 0.5).slice(0, 4).map((p) => p.id), by = S.finalStrength(D2, s, 'lord'), b = boardFor(F.job, F.enemy, s.seed), at = spots(D2, s, ids, b), f = newFight(S.G, { ...missionFight(S.G, b, S.levelOn(D2, 720), by), seed: seed * 50 + i, mine: at.map((u) => ({ ...S.squadUnit(D2, s, u.id, ids), x: u.spot[0], y: u.spot[1] })) }); playOn(f, 'greedy'); out.push({ job: 'boss', side: F.enemy, n: 4, by: by.by, avg: avg(ids.map((id) => S.rate(D2, s, S.byId(s, id)))), won: +(f.over === 'won') }); } } }); return out;
  },
  campaign(seed, style, fight = 'greedy') {
    let cared = 0; const STOP = new Set(['mission', 'arrived', 'trained', 'forged', 'healed', 'home', 'built', 'missed', 'march', 'expiring', 'warlord']), reps = [], T = { orders: 0, sends: 0, apart: 0, day: 0, empty: 0, live: 0, gap: 0, long: 0, stops: 0, two: 0 }; let stops = 0;
    const s = playCampaign(D, seed, style, { fight, on(o, s) { T.orders++; cared++; T[o.do] = (T[o.do] ?? 0) + 1; }, report(r) { reps.push(r); },
      watch(s) { T.day++; if (!S.todo(D, s).some((t) => t.k !== 'give')) T.empty++; const ev = s.log.filter((e) => e.day === s.day && STOP.has(e.t)).length; if (ev) { stops++; if (S.todo(D, s).length || cared) T.live++; T.long = Math.max(T.long, T.gap); T.gap = 0; } T.gap++; cared = 0; if (s.squads.length > 1) T.two++; } });
    const F = S.fighters(s); return { seed, won: s.over.won, why: s.over.why, day: s.day, threat: s.threat, count: s.count, T, used: F.filter((p) => p.fights > 0).length, often: F.filter((p) => p.fights >= 3).length, size: F.length, top4: avg(F.map((p) => p.fights).sort((a, b) => b - a).slice(0, 4)) * 4 / Math.max(1, F.reduce((a, p) => a + p.fights, 0)), lv: F.map((p) => p.lv).sort((a, b) => b - a), reps: reps.map((r) => ({ kind: r.kind, job: r.job, won: r.won, turns: r.turns, freed: r.freed.length, downs: r.rows.filter((x) => x.down).length })), log: stops, kinds: s.log.reduce((o, e) => ({ ...o, [e.t]: (o[e.t] ?? 0) + 1 }), {}) };
  },
  // each kind of mission, played by one who pushes and one who waits, with the same people
  push(seed) { const out = []; playCampaign(D, seed, 'sensible', { on(o, s) { if (o.do !== 'send') return; const m = s.missions.find((x) => x.n === o.m); for (const b of ['greedy', 'planner', 'wait4', 'waits', 'nearest']) { const f = trial(D, s, m, o.ids, m.seed, b); out.push({ job: m.job, b, won: +(f.over === 'won'), turns: f.turn, freed: f.captives.filter((c) => c.state === 'free').length, up: f.units.filter((u) => !u.side && (u.alive || u.gone)).length }); } } }); return out; },
  // is sending the four strongest at home the best thing to do? From each choice of a sensible campaign, the campaign is finished both ways
  four(seed) {
    const out = []; let k = 0; playCampaign(D, seed, 'sensible', { on(o, s) { if (o.do !== 'send' || k++ % 3 !== seed % 3) return; const m = s.missions.find((x) => x.n === o.m), before = unsend(s, m); const free = S.fighters(before).filter((p) => S.isFree(D, before, p)).sort((a, b) => S.rate(D, before, b) - S.rate(D, before, a)).slice(0, 4).map((p) => p.id); if (free.length < 4) return;
      const go = (ids) => { const c = structuredClone(before); if (S.order(D, c, { do: 'send', m: m.n, ids })) return null; return finish(c); }, a = go(free), b = go(o.ids); if (a !== null && b !== null) out.push({ same: free.every((id) => o.ids.includes(id)), strong: a, spare: b }); } }); return out;
  },
};
const trial = (D, s, m, ids, seed, bot) => { const b = boardFor(m.job, m.enemy, m.map, m.flip), at = spots(D, s, ids, b), F = missionFight(S.G, b, S.levelOn(D, m.opens), S.strengthOf(D, m.opens, m.hard, m.job)), f = newFight(S.G, { ...F, seed, mine: at.map((u) => ({ ...S.squadUnit(D, s, u.id, ids), x: u.spot[0], y: u.spot[1] })) }); playOn(f, bot); return f; };
const unsend = (s, m) => { const c = structuredClone(s); c.squads = c.squads.filter((q) => q.m !== m.n); c.missions.find((x) => x.n === m.n).state = 'open'; return c; };
function finish(s) { while (!s.over) { if (s.fight) { playFight(D, s); continue; } if (s.final) return S.fighters(s).length ? 100 - s.threat + avg(S.defenders(D, s).map((p) => S.rate(D, s, p)).sort((a, b) => b - a).slice(0, 8)) : 0; manage(D, s, 'sensible', (o) => S.order(D, s, o)); S.tick(D, s); } return 0; }

if (process.send) process.on('message', ({ id, fn, args }) => process.send({ id, out: JOBS[fn](...args) }));
else {
  const pool = cpus().map(() => fork(process.argv[1], process.argv.slice(2))); let seq = 0; const wait = new Map(); for (const w of pool) w.on('message', ({ id, out }) => { wait.get(id)(out); wait.delete(id); });
  const all = (fn, list) => Promise.all(list.map((args) => new Promise((ok) => { const id = seq++; wait.set(id, ok); pool[id % pool.length].send({ id, fn, args }); }))), seeds = Array.from({ length: N }, (_, i) => i + 1);
  if (has('odds')) {
    const X = (await all('odds', seeds.map((x) => [x + 1000]))).flat(), P = structuredClone(FIT); for (const j of new Set(X.map((x) => x.job))) P.job[j] ??= 0; for (const j of new Set(X.map((x) => x.side))) P.side[j] ??= 0; P.base = 1;
    for (let it = 0; it < 6000; it++) { const g = { base: 0, rating: 0, by: 0, count: { 1: 0, 2: 0, 3: 0 }, job: {}, side: {} }; for (const x of X) { const z = P.base + P.rating * (x.avg - 88) + P.by * (x.by - 100) + P.count[x.n] + P.job[x.job] + P.side[x.side], e = x.won - 1 / (1 + Math.exp(-z)); g.base += e; g.rating += e * (x.avg - 88); g.by += e * (x.by - 100); if (x.n < 4) g.count[x.n] += e; g.job[x.job] = (g.job[x.job] ?? 0) + e; g.side[x.side] = (g.side[x.side] ?? 0) + e; }
      const n = X.length; P.base += (0.5 * g.base) / n; P.rating += (0.002 * g.rating) / n; P.by += (0.002 * g.by) / n; for (const k of [1, 2, 3]) P.count[k] += (2 * g.count[k]) / n; for (const k in g.job) P.job[k] += (1 * g.job[k]) / n; for (const k in g.side) P.side[k] += (1 * g.side[k]) / n; }
    const r = (o) => (typeof o === 'number' ? +o.toFixed(3) : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +v.toFixed(2)]))); console.log(`${X.length} fights. FIT = ${JSON.stringify(Object.fromEntries(Object.entries(P).map(([k, v]) => [k, r(v)])))}`);
    Object.assign(FIT, P); const B = {}; for (const x of X) { const c = 1 / (1 + Math.exp(-score(x.avg, x.n, x.job, x.side, { by: x.by }))), k = Math.floor(c * 5); (B[k] ??= []).push([c, x.won]); } for (const k in B) console.log(`said ${pct(avg(B[k].map((x) => x[0])))}, won ${pct(avg(B[k].map((x) => x[1])))} (${B[k].length})`);
  } else {
    const L = []; for (const st of (arg('styles', Object.keys(STYLES).join())).split(',')) { const r = (await all('campaign', seeds.map((x) => [x, st]))); L.push([st, r]); const J = (k) => r.flatMap((c) => c.reps).filter((x) => (k ? x.job === k && x.kind === 'mission' : x.kind === 'mission')), W = (l) => pct(avg(l.map((x) => +x.won)));
      console.log(`${st}: won ${pct(avg(r.map((c) => +c.won)))}, by threat ${pct(avg(r.map((c) => +(c.why === 'threat'))))}, threat at end ${avg(r.map((c) => c.threat)).toFixed(0)}, missions fought ${avg(r.map((c) => c.count.won + c.count.lost)).toFixed(1)} won ${W(J())} (${['rescue', 'kills', 'camps'].map((k) => `${k} ${W(J(k))}`).join(' ')}) missed ${avg(r.map((c) => c.count.missed)).toFixed(1)}, gate ${W(r.flatMap((c) => c.reps).filter((x) => x.kind === 'gate'))} lord ${W(r.flatMap((c) => c.reps).filter((x) => x.kind === 'lord'))}, used ${avg(r.map((c) => c.used)).toFixed(1)}/${avg(r.map((c) => c.size)).toFixed(1)}, 3+ fights ${avg(r.map((c) => c.often)).toFixed(1)}, top four's share ${pct(avg(r.map((c) => c.top4)))}, downs ${avg(J().map((x) => x.downs)).toFixed(1)}, orders ${avg(r.map((c) => c.T.orders)).toFixed(0)}, stops ${avg(r.map((c) => c.log)).toFixed(0)} (something to decide at ${pct(avg(r.map((c) => c.T.live / c.log)))}, longest run ${avg(r.map((c) => c.T.long)).toFixed(0)} days), empty days ${pct(avg(r.map((c) => c.T.empty / c.T.day)))}, two out ${pct(avg(r.map((c) => c.T.two / c.T.day)))}, days stopped by ${JSON.stringify(Object.fromEntries(['trained','healed','home','mission','expiring','forged'].map((k) => [k, Math.round(avg(r.map((c) => c.kinds[k] ?? 0)))])))}, lv ${avg(r.map((c) => c.lv[0])).toFixed(1)}/${avg(r.map((c) => c.lv[7])).toFixed(1)}/${avg(r.map((c) => c.lv[14])).toFixed(1)}`); }
    if (has('push') || has('write')) { const P = (await all('push', seeds.slice(0, Math.min(N, 24)).map((x) => [x]))).flat(); L.push(['push', P]); for (const j of ['rescue', 'kills', 'camps']) console.log(j, ['greedy', 'planner', 'wait4', 'waits', 'nearest'].map((b) => { const l = P.filter((x) => x.job === j && x.b === b); return `${b} ${pct(avg(l.map((x) => x.won)))} ${avg(l.map((x) => x.turns)).toFixed(1)}t${j === 'rescue' ? ` freed ${avg(l.map((x) => x.freed)).toFixed(1)}` : ''}`; }).join(' | ')); }
    if (has('four') || has('write')) { const F = (await all('four', seeds.slice(0, Math.min(N, 24)).map((x) => [x]))).flat(); L.push(['four', F]); const d = F.map((x) => x.strong - x.spare); console.log(`the four strongest: best or as good ${pct(avg(d.map((x) => +(x >= 0))))}, clearly better ${pct(avg(d.map((x) => +(x > 1))))}, clearly worse ${pct(avg(d.map((x) => +(x < -1))))} of ${F.length}; the sensible pick was already those four ${pct(avg(F.map((x) => +x.same)))}`); }
    if (has('write')) { const { write } = await import('./castle-report.mjs'); writeFileSync('BALANCE-CASTLE.md', write(D, Object.fromEntries(L), N)); console.log('BALANCE-CASTLE.md written'); }
  }
  for (const w of pool) w.kill();
}
