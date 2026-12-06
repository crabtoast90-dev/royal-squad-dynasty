// npm run sim: play many seeded eras with two bots (sensible and random) and rewrite
// BALANCE.md in plain words against the targets in src/dynasty/data.js. Rerun after any
// tuning change and quote the headline back.
//   npm run sim                      the current numbers plus the candidate sets
//   npm run sim -- --tune=path:value try numbers by name on top of the current ones
import { writeFileSync } from 'node:fs';
import { DYNASTY } from '../src/dynasty/data.js';
import { runMany, measure, pickSpread, generations } from '../src/dynasty/measure.js';
import { playEra, eraDigest } from '../src/dynasty/sim.js';
import { BOTS } from '../src/dynasty/bots.js';
import { applyTune } from '../src/tune.js';

const TUNE = process.argv.find((a) => a.startsWith('--tune='))?.slice(7);
const BASE = applyTune(DYNASTY, TUNE);
const N = BASE.simEras;
const out = [];
const line = (s = '') => out.push(s);
const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const t0 = Date.now();

// The current numbers and each candidate set, on the same seeds.
const sets = [['Current numbers', TUNE ?? '', BASE], ...Object.entries(BASE.candidates).map(([name, tune]) => [name, tune, applyTune(BASE, tune)])];
const runs = sets.map(([name, tune, data]) => {
  const sensible = runMany(data, 'sensible', N);
  const random = runMany(data, 'random', N);
  return { name, tune, data, sensible, random, m: measure(data, sensible, random) };
});
const cur = runs[0];
const passing = runs.slice(1).filter((r) => r.m.passed === r.m.total);

// Determinism: the same seed and the same picks give the same era.
const same = eraDigest(playEra(BASE, 1, BOTS.sensible)) === eraDigest(playEra(BASE, 1, BOTS.sensible));

line('# Balance report');
line();
line(`Written by \`npm run sim\` on ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC from ${N} seeded 20-year eras per bot (seeds 1-${N})${TUNE ? `, with --tune=${TUNE}` : ''}. Do not edit by hand.`);
line();
line('## Headline');
line();
const fails = cur.m.results.filter((r) => !r.pass);
line(`- **The current numbers pass ${cur.m.passed} of ${cur.m.total} targets.**${fails.length ? ` They fail: ${fails.map((f) => `${f.label.split(':')[0].replace(/^(.)/, (c) => c.toLowerCase())} (${f.value})`).join('; ')}.` : ''}`);
line(`- **${passing.length} of ${runs.length - 1} candidate tuning sets pass all ${cur.m.total}**: ${passing.map((r) => r.name).join(', ') || 'none'}. They are listed below for you to pick from; the game keeps the current numbers until you do.`);
line(`- Picks matter: with the current numbers the sensible bot beats the year-20 boss ${cur.m.results.find((r) => r.key === 'bossSensible').value} of the time, the random bot ${cur.m.results.find((r) => r.key === 'bossRandom').value}.`);
line(`- The ordinary yearly battles are too easy in this placeholder battle: the sensible bot wins ${cur.m.extra.yearlyWinSensible.toFixed(0)}% of years 1-19 and the random bot ${cur.m.extra.yearlyWinRandom.toFixed(0)}%. Only the boss tests the squad. Lane B (the battle) owns this.`);
line(`- Same seed, same picks, same era: ${same ? 'yes' : 'NO, the sim is not deterministic'}.`);
line();

line('## Every target, current numbers and the candidate sets');
line();
line(`| Target | ${runs.map((r) => r.name).join(' | ')} |`);
line(`|---|${runs.map(() => '---').join('|')}|`);
for (let i = 0; i < cur.m.results.length; i++) {
  line(`| ${cur.m.results[i].label} | ${runs.map((r) => `${r.m.results[i].pass ? 'PASS' : '**FAIL**'}: ${r.m.results[i].value}`).join(' | ')} |`);
}
line(`| **Targets passed** | ${runs.map((r) => `**${r.m.passed} of ${r.m.total}**`).join(' | ')} |`);
line();
line('Notes on how each target is measured (sensible bot unless it says random):');
line();
for (const r of cur.m.results) if (r.detail) line(`- ${r.label.split(':')[0]}: ${r.detail}`);
line();

line('## The candidate sets in plain words');
line();
line('Each set changes only numbers already in `src/dynasty/data.js`. Every set turns on **house dominance**, which fills a gap in the pitch: it says a child carries two gift genes and one is expressed, but not which. With no preference (the current numbers) about 60% of births come out with a gift that differs from their house, because nearly every pairing is between two houses. Dominance means "when a child carries its house\'s founding gift, that gift usually shows". It needs your OK as a rule, not just a number.');
line();
const say = {
  'A. Strong houses': 'Houses keep their gift almost always (95%), but starting families hide more off-gifts (20%), so surprises come from old blood resurfacing. Married couples have more further children (20% a year, 5 years apart); growing close needs a bond of 5. Boss health 1000.',
  'B. Middle road': 'Houses keep their gift 90% of the time; 10% hidden off-gifts in the starting families. Few further children (10% a year, 4 years apart); growing close needs a bond of 4. Boss health 950.',
  'C. Fewer surprises': 'Houses keep their gift 85% of the time; only 5% hidden off-gifts, so surprises come mostly from cross-house children. Few further children (10% a year, 3 years apart); growing close needs a bond of 5. Dual-domain slightly rarer (4%). Boss health 950.',
};
for (const r of runs.slice(1)) {
  line(`- **${r.name}** (${r.m.passed} of ${r.m.total}). ${say[r.name] ?? ''}`);
  line(`  Numbers: \`${r.tune}\``);
}
line();

line('## Other numbers worth watching (current numbers)');
line();
const s = cur.sensible;
line(`- Deaths (third time downed) per era: sensible ${cur.m.extra.deathsSensible.toFixed(2)}, random ${cur.m.extra.deathsRandom.toFixed(2)}.`);
line(`- Fighters downed per battle (sensible): ${avg(s.flatMap((m) => m.downs.slice(0, -1))).toFixed(2)} in years 1-19, ${avg(s.map((m) => m.downs.at(-1))).toFixed(2)} in the boss fight.`);
line(`- Births per era: ${cur.m.extra.birthsPerEra.toFixed(1)}. Recruits arrive only when the roster is short.`);
line(`- Adult milestone cards that waited a year because the year was full: ${avg(s.map((m) => m.deferred)).toFixed(2)} per era.`);
line(`- Squad strength (sensible / random, a rough sum the bots use): year 1 ${avg(s.map((m) => m.squadPower[0])).toFixed(0)} / ${avg(cur.random.map((m) => m.squadPower[0])).toFixed(0)}, year 20 ${avg(s.map((m) => m.squadPower[19])).toFixed(0)} / ${avg(cur.random.map((m) => m.squadPower[19])).toFixed(0)}. The gap is lineup choice (the random bot fields weak or ageing fighters) plus class and growth picks.`);
const cardYears = Array.from({ length: BASE.era.years }, (_, y) => avg(s.map((m) => m.cardsPerYear[y])).toFixed(1));
line(`- Cards before the lineup, by year: ${cardYears.join(', ')}.`);
line();

// Report only: picks that look automatic.
line('## Report only: picks that look automatic (sensible bot, current numbers)');
line();
line('For each card, how often the sensible bot takes each kind of option when it is offered. A kind taken more than 70% of the time it is offered (where an even three-way split is 33%) means that pick is close to automatic: a sign the card needs a real trade-off. No-pick cards (Wed or parted, Downed) are left out.');
line();
const spread = pickSpread(s);
let autoPicks = 0;
let allPicks = 0;
const C = BASE.content;
const cardName = (t) => (C.MILESTONES[t] ?? C.EVENTS[t])?.name ?? t;
for (const [card, kinds] of Object.entries(spread)) {
  const ks = Object.entries(kinds).filter(([k]) => k !== 'continue');
  if (!ks.length) continue;
  const rows = ks.map(([k, r]) => ({ k, rate: (100 * r.picked) / r.offered, picked: r.picked, offered: r.offered })).sort((a, b) => b.rate - a.rate);
  const auto = rows.filter((x) => x.rate > 70);
  for (const x of rows) { allPicks += x.picked; if (x.rate > 70) autoPicks += x.picked; }
  line(`- **${cardName(card)}**${auto.length ? ' (looks automatic)' : ''}: ${rows.map((x) => `${x.k} ${x.rate.toFixed(0)}%`).join(', ')}.`);
}
line();
line(`Overall, ${((100 * autoPicks) / (allPicks || 1)).toFixed(0)}% of the sensible bot's picks went to an option kind it takes more than 70% of the time it is offered.`);
line();

// Report only: bloodline depth over a full 80-year campaign.
const longRuns = Array.from({ length: BASE.longRuns }, (_, i) => playEra(BASE, i + 1, BOTS.sensible, { years: BASE.longRunYears }).metrics);
const gens = generations(longRuns);
const dist = {};
for (const g of gens) dist[g.maxBorn] = (dist[g.maxBorn] ?? 0) + 1;
const firstBorn = (gen) => avg(longRuns.map((m) => m.births.find((b) => b.generation === gen)?.year).filter((y) => y));
const firstFights = (gen) => avg(longRuns.map((m) => m.coaGen.find((c) => c.generation === gen)?.year).filter((y) => y));
line(`## Report only: bred cycles over ${BASE.longRunYears} years (sensible bot, ${BASE.longRuns} campaigns)`);
line();
line('Children on the starting roster count as cycle 0 (steered, not bred). Cycle 1 is the first child the player breeds; cycle 2 is a child of a cycle-1 parent, and so on. The pitch expects a pushed line to reach cycle 4 (born around year 55, fighting from year 71).');
line();
line(`- Deepest cycle born per campaign: ${Object.entries(dist).sort().map(([g, n]) => `cycle ${g} in ${Math.round((100 * n) / gens.length)}%`).join(', ')}.`);
for (let g = 1; g <= 5; g++) {
  const b = firstBorn(g);
  if (!b) continue;
  const f = firstFights(g);
  line(`- Cycle ${g}: first born around year ${b.toFixed(0)}${f ? `, first comes of age around year ${f.toFixed(0)}` : ''} (pitch: born ${[1, 19, 37, 55][g - 1] ?? '-'}, fights from ${[17, 35, 53, 71][g - 1] ?? '-'}).`);
}
line(`- Boss wins across the four eras (sensible): ${[0, 1, 2, 3].map((e) => `era ${e + 1} ${Math.round(100 * avg(longRuns.map((m) => (m.bosses?.[e] ? 1 : 0))))}%`).join(', ')}. Later eras use a placeholder step-up (\`era.eraStep\`).`);
line();
line(`Run time ${((Date.now() - t0) / 1000).toFixed(0)} s.`);

writeFileSync('BALANCE.md', out.join('\n') + '\n');
console.log(out.slice(0, 12).join('\n'));
console.log('\n(full report in BALANCE.md)');
