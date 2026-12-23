// Does the enemy's identity ask for a different squad? Squads with random sheets, by how many of them brought one of the answers the
// hint points at (identities.js, answers): none, or half the squad and more. node scripts/answers.mjs [fights per enemy]
import { ERA8 as D } from '../src/dynasty/era8.js';
import { newEra } from '../src/dynasty/sim.js';
import { fighters } from '../src/dynasty/people.js';
import { identityFoes, realBattle, freePlace, answersIt } from '../src/dynasty/kit.js';
import { randomSheet } from './worth.mjs';
import { shuffle } from '../src/dynasty/rng.js';
export function answers(n, salt = 3, list = Object.keys(D.real.identities)) {
  const out = {};
  for (const id of list) {
    const r = { rng: salt * 90001 }, t = { none: [0, 0], some: [0, 0], half: [0, 0] }; let s;
    for (let i = 0; i < n; i++) {
      if (i % 40 === 0) s = newEra(D, salt * 1000 + i);
      s.year = 3 + (i % 5); const size = (id === 'swarm' ? 3 : 2) + (i % (id === 'swarm' ? 4 : 5)); s.sizes[s.year] = size; s.foes = identityFoes(D, s, id, size);
      const plan = [], squad = shuffle(r, fighters(s)).slice(0, size); for (const p of squad) { randomSheet(r, p); plan.push({ id: p.id, at: freePlace(D, p, plan.map((u) => u.at)), order: p.order, react: p.react }); }
      const has = squad.filter((p) => answersIt(D, id, p)).length / size, k = has === 0 ? 'none' : has >= 0.5 ? 'half' : 'some', w = realBattle(D, s, plan, { log: false }).win;
      t[k][0] += w; t[k][1]++;
    }
    out[id] = Object.fromEntries(Object.entries(t).map(([k, [w, m]]) => [k, m ? (100 * w) / m : null]).concat([['n', t.none[1]]]));
  }
  return out;
}
if (process.argv[1].endsWith('answers.mjs')) for (const [id, x] of Object.entries(answers(+(process.argv[2] ?? 3000), 3, process.argv[3]?.split(',')))) console.log(`${id}: no answer ${x.none?.toFixed(0)}% (${x.n}), some ${x.some?.toFixed(0)}%, half or more ${x.half?.toFixed(0)}% → +${(x.half - x.none).toFixed(0)}`);
