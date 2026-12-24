// npm run grid: the grid fight's warning signs, measured with the scripted players. Writes BALANCE-GRID.md.
import { writeFileSync } from 'node:fs';
import { GRID } from '../src/grid/data.js';
import { many } from '../src/grid/measure.js';
const N = Number(process.argv[2]) || 200, flat = { ...GRID, rules: { ...GRID.rules, side: 1, behind: 1 } }, out = [], one = (x) => x.toFixed(1);
const row = (b, name, r) => `| ${b.name} | ${name} | ${r.win}% | ${one(r.turns)} | ${one(r.up)} | ${one(r.minutes)} | ${r.side}% | ${r.behind}% | ${r.bonus}% | ${r.fresh}% |`;
out.push('# The grid fight: balance', '', `Written by \`npm run grid\` (${N} fights a line, new starting squares each time). These say where the fight may be hollow, not whether it is fun.`, '',
  '- **Nearest** always hits the nearest enemy, with its ability when that is ready, from the first square it finds.', '- **Greedy** takes the best order it can see and never thinks about the enemy\'s answer.', '- **Planner** plays the enemy\'s answer in its head before each order.', '- **Planner, blind** is the same player, but cannot see which side a hit comes from.', '- Minutes are an estimate: 10 seconds a person for each order, 35 seconds placing, and the time things take to play out at 1× speed.', '',
  '| Board | Player | Wins | Turns | Still up (of 4) | Minutes | Hits from the side | From behind | Share of damage that is the side and behind bonus | Ability used the first time it could be |', '|---|---|---|---|---|---|---|---|---|---|');
for (const b of GRID.boards) { for (const [n, bot] of [['Nearest', 'nearest'], ['Greedy', 'greedy'], ['Planner, blind', 'blind'], ['Planner', 'planner']]) out.push(row(b, n, many(GRID, b, bot, bot === 'nearest' ? N : Math.ceil(N / 2)))); out.push(row(b, 'Planner, with no bonus for side or behind', many(flat, b, 'planner', Math.ceil(N / 2)))); console.log(b.name); }
writeFileSync('BALANCE-GRID.md', `${out.join('\n')}\n`); console.log(out.slice(12).join('\n'));
