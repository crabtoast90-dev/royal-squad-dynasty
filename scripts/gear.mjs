// What a piece of equipment (or a mastered action) is worth: the same squad, enemy and dice with and without it on one fielded adult,
// against enemies made hard enough that wins are a coin flip. Also with the piece on whoever in the squad it suits best.
//   node scripts/gear.mjs [fights] [which,...]
import { ERA8 as BASE } from '../src/dynasty/era8.js';
import { newEra } from '../src/dynasty/sim.js';
import { fighters } from '../src/dynasty/people.js';
import { identityFoes, realBattle, worth } from '../src/dynasty/kit.js';
import { sensiblePlan } from '../src/dynasty/bots.js';
import { pick, shuffle } from '../src/dynasty/rng.js';

const D = structuredClone({ ...BASE, real: { ...BASE.real, identities: null } }); D.real.identities = BASE.real.identities; D.real.foes.ease *= +(process.env.EASE ?? 0.92);
const n = +(process.argv[2] ?? 600), list = process.argv[3] ? process.argv[3].split(',') : [...Object.keys(D.combat.gear), 'honed'];
for (const id of list) {
  const r = { rng: 4242 }; let s, a = 0, b = 0, c = 0, moved = 0, fell = [0, 0];
  for (let i = 0; i < n; i++) {
    if (i % 25 === 0) s = newEra(D, 9000 + i);
    s.year = 3 + (i % 5); const size = 2 + (i % 5), ids = Object.keys(D.real.identities).filter((k) => k !== 'swarm' || size > 2), squad = shuffle(r, fighters(s)).slice(0, size);
    s.sizes[s.year] = size; s.foes = identityFoes(D, s, pick(r, ids), size);
    const go = (star) => {
      if (star) { if (id === 'honed') star.honed = [...star.order]; else star.gear = [{ n: 1, id, past: [] }]; }
      const rep = realBattle(D, s, sensiblePlan(D, s, squad.map((p) => p.id)), { log: false }), w = worth(D, squad[0], null); for (const p of squad) { p.gear = []; p.honed = []; } return { win: +rep.win, w };
    };
    const x = go(null), y = go(squad[0]); a += x.win; b += y.win; moved += y.w - x.w;
    const best = Math.max(x.win, ...squad.map((p) => go(p).win)); c += best;
  }
  console.log(`${id} (${D.combat.gear[id]?.rarity ?? 'three mastered'}) from ${((100 * a) / n).toFixed(0)}%: ${(100 * (b - a) / n).toFixed(1)} on anyone; Rating ${(moved / n).toFixed(1)}`);
}
