// npm run grid: the grid fight's warning signs, measured with the scripted players. Writes BALANCE-GRID.md.
import { writeFileSync } from 'node:fs';
import { GRID } from '../src/grid/data.js';
import { many, finish } from '../src/grid/measure.js';
import { ERA, YEAR_BOARD, begin, pickFour, playOut } from '../src/grid/year/rules.js';
import { newEra, choose } from '../src/dynasty/sim.js';
import { sensibleBot } from '../src/dynasty/bots.js';
const N = Number(process.argv[2]) || 200, flat = { ...GRID, rules: { ...GRID.rules, side: 1, behind: 1 } }, out = [], one = (x) => x.toFixed(1);
const row = (b, name, r) => `| ${b.name} | ${name} | ${r.win}% | ${one(r.turns)} | ${one(r.up)} | ${one(r.minutes)} | ${r.side}% | ${r.behind}% | ${r.bonus}% | ${r.fresh}% |`;
out.push('# The grid fight: balance', '', `Written by \`npm run grid\` (${N} fights a line, new starting squares each time). These say where the fight may be hollow, not whether it is fun.`, '',
  '- **Nearest** always hits the nearest enemy, with its ability when that is ready, from the first square it finds.', '- **Greedy** takes the best order it can see and never thinks about the enemy\'s answer.', '- **Planner** plays the enemy\'s answer in its head before each order.', '- **Planner, blind** is the same player, but cannot see which side a hit comes from.', '- Minutes are an estimate: 10 seconds a person for each order, 35 seconds placing, and the time things take to play out at 1× speed.', '',
  '| Board | Player | Wins | Turns | Still up (of 4) | Minutes | Hits from the side | From behind | Share of damage that is the side and behind bonus | Ability used the first time it could be |', '|---|---|---|---|---|---|---|---|---|---|');
for (const b of GRID.boards) { for (const [n, bot] of [['Nearest', 'nearest'], ['Greedy', 'greedy'], ['Planner, blind', 'blind'], ['Planner', 'planner']]) out.push(row(b, n, many(GRID, b, bot, bot === 'nearest' ? N : Math.ceil(N / 2)))); out.push(row(b, 'Planner, with no bonus for side or behind', many(flat, b, 'planner', Math.ceil(N / 2)))); console.log(b.name); }
// ---- the grid era: the same squad in the same fight, once with each player; the year goes on with Greedy's result
const E = Math.ceil(N / 8), sum = {}, by = {}, len = []; let four = 0, fights = 0; const kept = {};
const put = (o, k, w, r) => { const t = ((o[k] ??= {})[w] ??= { n: 0, won: 0, turns: 0, up: 0, minutes: 0, side: 0, behind: 0, hits: 0, bonus: 0, dealt: 0, fresh: 0, freshUsed: 0 }); t.n++; for (const q of Object.keys(t)) if (q !== 'n') t[q] += +r[q]; };
for (let i = 1; i <= E; i++) {
  const s = newEra(ERA, i); let cards = 0, mins = 0, last = '';
  while (!s.over) {
    if (s.pending.type !== 'lineup') { const c = s.pending; cards++; mins += c.options.length > 1 ? 0.5 : 0.17; choose(ERA, s, sensibleBot(ERA, s)); continue; }
    const plan = pickFour(ERA, s), now = plan.map((u) => u.id).sort().join(); fights++; if (now === last) four++; last = now;
    for (const w of ['nearest', 'greedy', 'planner']) { const r = finish(YEAR_BOARD, begin(ERA, s, plan), w); put(sum, 'all', w, r); put(by, s.foes.boss ? 'The Warlord (year 8)' : `Year ${s.year}`, w, r); put(kept, s.foes.name, w, r); if (w === 'planner') mins += r.minutes + 0.5; }
    plan[0].orders = playOut(begin(ERA, s, plan), 'greedy'); choose(ERA, s, plan);
  }
  len.push([cards, mins]);
}
const pc = (a, b) => `${Math.round((100 * a) / Math.max(1, b))}%`, line = (k, o) => `| ${k} | ${['nearest', 'greedy', 'planner'].map((w) => pc(o[w].won, o[w].n)).join(' | ')} | ${one(o.planner.turns / o.planner.n)} | ${one(o.planner.minutes / o.planner.n)} | ${one(o.planner.up / o.planner.n)} |`, P = sum.all.planner, avg = (i) => len.reduce((a, l) => a + l[i], 0) / len.length;
out.push('', '## The grid era', '', `${E} eras. The same four fighters in the same fight, once with each player; the family goes on from Greedy's result.`, '', '| Fight | Nearest wins | Greedy wins | Planner wins | Turns (Planner) | Minutes (Planner) | Still up (Planner) |', '|---|---|---|---|---|---|---|',
  line('All years', sum.all), ...Object.entries(by).sort((a, b) => a[0].startsWith('The') - b[0].startsWith('The') || (a[0] < b[0] ? -1 : 1)).map(([k, o]) => line(k, o)), ...Object.entries(kept).map(([k, o]) => line(k, o)), '',
  `- Planner's hits from the side ${pc(P.side, P.hits)}, from behind ${pc(P.behind, P.hits)}; that bonus is ${pc(P.bonus, P.dealt)} of the damage. The ability is used the first time it could be ${pc(P.freshUsed, P.fresh)} of the time.`,
  `- An era is about ${Math.round(avg(1) - avg(0) * 0.25)} to ${Math.round(avg(1))} minutes: eight fights of about ${one(P.minutes / P.n)} minutes, and ${Math.round(avg(0))} cards. An estimate: the fights as above, 30 seconds to read the page after each, and from a quick 15 to a careful 30 seconds a choice.`,
  `- The strongest four are the same as the year before in ${pc(four, fights - E)} of years.`);
writeFileSync('BALANCE-GRID.md', `${out.join('\n')}\n`); console.log(out.slice(12).join('\n'));
