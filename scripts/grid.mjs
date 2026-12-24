// npm run grid: the grid fight's warning signs, measured with the scripted players. Writes BALANCE-GRID.md. The eras are played in four parts at once.
import { fork } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { GRID } from '../src/grid/data.js';
import { many, finish, playMission } from '../src/grid/measure.js';
import { ERA, YEAR_BOARD, begin, pickFour, playOut } from '../src/grid/year/rules.js';
import { newEra, choose } from '../src/dynasty/sim.js';
import { sensibleBot } from '../src/dynasty/bots.js';
const PART = process.argv.find((a) => a.startsWith('--eras='))?.slice(7).split('-').map(Number);
const N = Number(process.argv[2]) || 60, flat = { ...GRID, rules: { ...GRID.rules, side: 1, behind: 1 } }, out = [], one = (x) => x.toFixed(1);
// ---- one part of the eras: the same squad in the same fight, once with each player; the year goes on with Greedy's result
const FEW = ['nearest', 'greedy'];
if (PART) {
  const res = { by: {}, len: [], same: 0, fights: 0, levels: [] };
  const put = (k, w, r, was) => { const t = ((res.by[k] ??= {})[w] ??= { n: 0, won: 0, turns: 0, up: 0, minutes: 0, side: 0, behind: 0, hits: 0, bonus: 0, dealt: 0, fresh: 0, freshUsed: 0, twice: 0, twiceOn: 0, sent: 0, brought: 0, best: 0, rest: 0 }); t.n++; for (const q of Object.keys(t)) if (typeof r[q] === 'number' || typeof r[q] === 'boolean') if (q !== 'n') t[q] += +r[q]; const up = r.levels.map((l, i) => l - was[i]).sort((a, b) => b - a); t.brought += up.length; t.best += up[0]; t.rest += up.slice(1).reduce((a, b) => a + b, 0) / (up.length - 1); };
  for (let i = PART[0]; i <= PART[1]; i++) {
    const s = newEra(ERA, i); let cards = 0, mins = 0, last = '';
    while (!s.over) {
      if (s.pending.type !== 'lineup') { const c = s.pending; cards++; mins += c.options.length > 1 ? 0.5 : 0.17; choose(ERA, s, sensibleBot(ERA, s)); continue; }
      const plan = pickFour(ERA, s), now = plan.map((u) => u.id).sort().join(); res.fights++; if (now === last) res.same++; last = now; const M = s.foes.board.title, side = YEAR_BOARD.sides[s.foes.side].name;
      for (const w of FEW) { const f = begin(ERA, s, plan), was = f.units.filter((u) => !u.side).map((u) => u.lv), r = finish(YEAR_BOARD, f, w); for (const k of ['all', `year ${s.year}`, `mission ${M}`, `side ${side}`]) put(k, w, r, was); if (w === 'greedy') { mins += r.minutes + 0.5; res.levels.push([s.year, Math.max(...r.levels), Math.min(...r.levels)]); } }
      plan[0].orders = playOut(begin(ERA, s, plan), 'greedy'); choose(ERA, s, plan);
    }
    res.len.push([cards, mins]);
  }
  process.send(res); await new Promise((ok) => setTimeout(ok, 50)); process.exit(0);
}
const row = (b, name, r) => `| ${b.name} | ${name} | ${r.win}% | ${one(r.turns)} | ${one(r.up)} | ${one(r.minutes)} | ${r.side}% | ${r.behind}% | ${r.bonus}% | ${r.fresh}% |`;
out.push('# The grid fight: balance', '', `Written by \`npm run grid\` (${N} fights a line, new starting squares each time). These say where the fight may be hollow, not whether it is fun.`, '',
  '- **Nearest** always hits the nearest enemy, with its ability when that is ready, from the first square it finds.', '- **Greedy** takes the best order it can see and never thinks about the enemy\'s answer.', '- **Planner** plays the enemy\'s answer in its head before each order.', '- **Planner, blind** is the same player, but cannot see which side a hit comes from.', '- Minutes are an estimate: 10 seconds a person for each order, 35 seconds placing, and the time things take to play out at 1× speed.', '',
  '| Board | Player | Wins | Turns | Still up (of 4) | Minutes | Hits from the side | From behind | Share of damage that is the side and behind bonus | Ability used the first time it could be |', '|---|---|---|---|---|---|---|---|---|---|');
for (const b of GRID.boards) { for (const [n, bot] of [['Nearest', 'nearest'], ['Greedy', 'greedy'], ['Planner, blind', 'blind'], ['Planner', 'planner']]) out.push(row(b, n, many(GRID, b, bot, bot === 'nearest' ? N : Math.ceil(N / 2)))); out.push(row(b, 'Planner, with no bonus for side or behind', many(flat, b, 'planner', Math.ceil(N / 2)))); console.log(b.name); }
// ---- the missions with plain level 3 fighters, and the eras (four parts side by side)
const E = Math.max(4, Math.ceil(N / 15) * 4), parts = Array.from({ length: 4 }, (_, i) => new Promise((ok, no) => { const c = fork(process.argv[1], [String(N), `--eras=${(i * E) / 4 + 1}-${((i + 1) * E) / 4}`]); let got = null; c.on('message', (m) => { got = m; }); c.on('exit', () => (got ? ok(got) : no(new Error('a part of the eras failed')))); }));
const res = (await Promise.all(parts)).reduce((a, b) => { for (const [k, o] of Object.entries(b.by)) for (const [w, t] of Object.entries(o)) { const z = ((a.by[k] ??= {})[w] ??= {}); for (const [q, v] of Object.entries(t)) z[q] = (z[q] ?? 0) + v; } a.len.push(...b.len); a.levels.push(...b.levels); a.same += b.same; a.fights += b.fights; return a; });
const M = Math.max(6, Math.round(N / 10)), SIDES = Object.keys(GRID.sides); out.push('', '## The missions', '', `Six (or fewer) plain fighters of level 3 on the large maps, ${M} fights a line, another enemy each time.`, '', '| Mission | Player | Wins | Turns | Still up | Minutes |', '|---|---|---|---|---|---|');
for (const [id, m] of Object.entries(GRID.missions)) for (const [n, bot] of [['Nearest', 'nearest'], ['Greedy', 'greedy']]) { const l = Array.from({ length: M }, (_, i) => playMission(GRID, id, SIDES[i % SIDES.length], bot, i + 1)), a = (k) => one(l.reduce((x, r) => x + +r[k], 0) / M); out.push(`| ${m.name} | ${n} | ${Math.round(100 * l.filter((r) => r.won).length / M)}% | ${a('turns')} | ${a('up')} of ${m.bring} | ${a('minutes')} |`); }
const pc = (a, b) => `${Math.round((100 * a) / Math.max(1, b))}%`, line = (k) => { const o = res.by[k], g = o.greedy, x = (q) => one(g[q] / g.n); return `| ${k === 'all' ? 'All fights' : k.replace(/^(mission|side) /, '').replace(/^year/, 'Year')} | ${FEW.map((w) => pc(o[w].won, o[w].n)).join(' | ')} | ${x('turns')} | ${x('minutes')} | ${x('up')} of ${x('brought')} | ${x('twice')} | ${x('twiceOn')} | +${x('best')} | +${x('rest')} |`; }, P = res.by.all.greedy, avg = (i) => res.len.reduce((a, l) => a + l[i], 0) / res.len.length, lv = (y, i) => one(res.levels.filter((l) => l[0] === y).reduce((a, l) => a + l[i], 0) / res.levels.filter((l) => l[0] === y).length);
out.push('', '## The grid era', '', `${E} eras. The same fighters in the same fight, once with each player; the family goes on from Greedy's result. All but the first two columns are Greedy's.`, '', '| Fight | Nearest wins | Greedy wins | Turns | Minutes | Still up | Yours struck twice | Theirs did | Levels gained: the most | The others |', '|---|---|---|---|---|---|---|---|---|---|',
  ...Object.keys(res.by).sort((a, b) => ['all', 'year', 'miss', 'side'].findIndex((p) => a.startsWith(p)) - ['all', 'year', 'miss', 'side'].findIndex((p) => b.startsWith(p)) || (a < b ? -1 : 1)).map(line), '',
  `- The highest and the lowest level in the squad after each fight: ${[2, 4, 6, 8].map((y) => `year ${y} ${lv(y, 1)} and ${lv(y, 2)}`).join(', ')}.`,
  `- Hits from the side ${pc(P.side, P.hits)}, from behind ${pc(P.behind, P.hits)}; that bonus is ${pc(P.bonus, P.dealt)} of the damage. The ability is used the first time it could be ${pc(P.freshUsed, P.fresh)} of the time.`,
  `- An era is about ${Math.round(avg(1) - avg(0) * 0.25)} to ${Math.round(avg(1))} minutes: four fights of about ${one(P.minutes / P.n)} minutes, and ${Math.round(avg(0))} cards. An estimate: the fights as above, 30 seconds to read the page after each, and from a quick 15 to a careful 30 seconds a choice.`,
  `- The strongest squad is the same as in the fight before ${pc(res.same, res.fights - E)} of the time.`);
writeFileSync('BALANCE-GRID.md', `${out.join('\n')}\n`); console.log(out.slice(12).join('\n'));
