// npm run depth: the slow half of the balance report (about 10 minutes on four processors), written to balance-depth.json, which
// npm run sim reads. Different squads and what an answer is worth (squads.mjs), signatures and builds (signs.mjs), and the grade's odds.
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { ERA8 } from '../src/dynasty/era8.js';
import { applyTune } from '../src/tune.js';
import { simplest, answerWorth, bareWins } from './squads.mjs';
import { measure, BUILDS } from './signs.mjs';
import { fingerprint } from './depth-key.mjs';

const part = process.argv.find((a) => a.startsWith('--part='))?.slice(7), avg = (l, f) => l.reduce((a, x) => a + f(x), 0) / (l.length || 1);
if (part) { // one piece of the work, answered as JSON
  const [what, a, b, tune] = part.split('|');
  const data = applyTune(ERA8, tune);
  const out = what === 'squads' ? simplest(data, +a, +b) : a.split(',').map((id) => ({ id, alone: measure(id, +b), build: BUILDS[id] ? measure(id, +b, { build: true, gear: true }) : null }));
  console.log(JSON.stringify(out));
} else {
  const run = (p) => new Promise((ok, no) => execFile('node', ['scripts/depth.mjs', `--part=${p}`], { maxBuffer: 1e9 }, (e, o) => (e ? no(e) : ok(JSON.parse(o)))));
  const squads = async (eras, tune = '') => { const l = (await Promise.all([1, 2, 3, 4].map((i) => run(`squads|${eras}|${i * 1000 + 1}|${tune}`)))).flat(), by = (id) => l.filter((x) => x.id === id);
    return { n: l.length, same: avg(l, (x) => +x.same), simple: avg(l, (x) => x.simple), best: avg(l, (x) => x.best), gap: avg(l.filter((x) => !x.same), (x) => x.best - x.simple),
      foes: Object.fromEntries(Object.keys(ERA8.real.identities).map((id) => { const g = by(id), b = g.filter((x) => x.bare !== null); return [id, { n: g.length, same: avg(g, (x) => +x.same), answer: answerWorth(g) / 2, bare: bareWins(g), bareN: b.length }]; })) }; };
  const signs = Object.keys(ERA8.combat.signs).filter((id) => ERA8.combat.signs[id].rarity === 'epic'), q = [0, 1, 2, 3].map((i) => signs.filter((_, j) => j % 4 === i).join());
  const sq = await squads(+process.argv[2] || 10); console.log(`different squads: the simple answer is best in ${Math.round(100 * sq.same)}% of ${sq.n}`);
  const epic = (await Promise.all(q.map((l) => run(`signs|${l}|2500`)))).flat(); console.log(epic.map((x) => `${x.id} +${(x.alone.sign - x.alone.none).toFixed(1)}`).join(', '));
  const sets = {}; for (const [name, tune] of Object.entries(ERA8.candidates)) { sets[name] = await squads(12, tune); console.log(`${name}: ${Math.round(100 * sets[name].same)}%`); }
  writeFileSync('balance-depth.json', JSON.stringify({ key: fingerprint(), sq, epic, sets }, null, 1));
}
