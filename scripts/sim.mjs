// npm run sim: play many seeded eras with two bots (sensible and random) and rewrite
// BALANCE.md in plain words against the targets in src/dynasty/data.js. Rerun after any
// tuning change and quote the headline back.
//   npm run sim                      the current numbers plus the candidate sets
//   npm run sim -- --tune=path:value try numbers by name on top of the current ones
import { writeFileSync } from 'node:fs';
import { DYNASTY } from '../src/dynasty/data.js';
import { runMany, measure, pickSpread, generations, deedTraitPct, classShares, yearSeconds, fightMinutes, obviousShare } from '../src/dynasty/measure.js';
import { playEra, eraDigest, newEra, choose } from '../src/dynasty/sim.js';
import { battleWords } from '../src/dynasty/battle.js';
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

// How long a year takes to play (A1): reading time per screen (data.ui.time) over 200 sensible eras.
const timedEras = Array.from({ length: 200 }, (_, i) => playEra(BASE, i + 1, BOTS.sensible));
const timed = timedEras.map((e) => yearSeconds(BASE, e));
const yearTimes = timed.flat().sort((a, b) => a - b);
const yt = { avg: avg(yearTimes), p10: yearTimes[Math.floor(yearTimes.length * 0.1)], p90: yearTimes[Math.floor(yearTimes.length * 0.9)], max: yearTimes.at(-1), era: avg(timed.map((e) => e.reduce((a, x) => a + x, 0))) / 60 };
// M1: the whole year with its fight (cards and report by reading time, plus the fight by turn time).
const fullYears = timedEras.flatMap((e, i) => timed[i].map((c, y) => c + (e.metrics.fights[y]?.minutes ?? 0) * 60)).sort((a, b) => a - b);
const fy = { avg: avg(fullYears) / 60, p10: fullYears[Math.floor(fullYears.length * 0.1)] / 60, p90: fullYears[Math.floor(fullYears.length * 0.9)] / 60, era: avg(timedEras.map((e, i) => timed[i].reduce((a, x) => a + x, 0) + e.metrics.fights.reduce((a, f) => a + f.minutes * 60, 0))) / 60 };

line('# Balance report');
line();
const YEARS = BASE.era.years;
const fmCur = fightMinutes(cur.sensible);
const obv = obviousShare(cur.sensible);
line(`Written by \`npm run sim\` on ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC from ${N} seeded ${YEARS}-year eras per bot (seeds 1-${N})${TUNE ? `, with --tune=${TUNE}` : ''}. Do not edit by hand.`);
line();
line('## Headline');
line();
const fails = cur.m.results.filter((r) => !r.pass);
line(`- **The current numbers pass ${cur.m.passed} of ${cur.m.total} targets.**${fails.length ? ` They fail: ${fails.map((f) => `${f.label.split(':')[0].replace(/^(.)/, (c) => c.toLowerCase())} (${f.value})`).join('; ')}.` : ''}`);
line(`- **${passing.length} of ${runs.length - 1} candidate tuning sets pass all ${cur.m.total}**: ${passing.map((r) => r.name).join(', ') || 'none'}. They are listed below as alternatives (Brian picked B on 2026-12-06; it is now the current numbers). Their old battle numbers were dropped with the B1 battle rework.`);
line(`- Picks matter: with the current numbers the sensible bot beats the year-${YEARS} boss ${cur.m.results.find((r) => r.key === 'bossSensible').value} of the time, the random bot ${cur.m.results.find((r) => r.key === 'bossRandom').value}.`);
line(`- Yearly battles can be lost: the sensible bot wins ${cur.m.extra.yearlyWinSensible.toFixed(0)}% of years 1-${YEARS - 1}, the random bot ${cur.m.extra.yearlyWinRandom.toFixed(0)}% (target, Brian 2026-12-06: sensible ${BASE.targets.yearlyWin.sensibleMin}-${BASE.targets.yearlyWin.sensibleMax}%, random under ${BASE.targets.yearlyWin.randomMax}%). See "The battle" below.`);
line(`- Fights (manual party battle, M1) take about ${fmCur.ordinary.avg.toFixed(1)} minutes in an ordinary year and ${fmCur.boss.avg.toFixed(1)} for the boss by turn-time estimate (targets 3-5 and 5-8). ${obv.pct.toFixed(0)}% of the sensible bot's battle turns had an obvious choice (${obv.onlyOnePct.toFixed(0)}% because only the basic attack was legal: no points).`);
line(`- Same seed, same picks, same era: ${same ? 'yes' : 'NO, the sim is not deterministic'}.`);
line(`- A year's cards take about ${yt.avg.toFixed(0)} s to play by reading-time estimate (target 60-90 s; most years ${yt.p10}-${yt.p90} s, longest ${yt.max} s); with its fight a year takes about ${fy.avg.toFixed(1)} minutes (most ${fy.p10.toFixed(1)}-${fy.p90.toFixed(1)}; the pitch's combat section: "a typical year should take 8 to 10 minutes"), a whole era about ${fy.era.toFixed(0)} minutes (the pitch: "about an hour"). See "How long a year takes".`);
line();

line('## Every target, current numbers and the candidate sets');
line();
line(`| Target | ${runs.map((r) => r.name).join(' | ')} |`);
line(`|---|${runs.map(() => '---').join('|')}|`);
for (let i = 0; i < cur.m.results.length; i++) {
  const lab = (x) => (x.reportOnly ? `report only (${x.met ? 'inside' : 'outside'} the range)` : x.pass ? 'PASS' : '**FAIL**');
  line(`| ${cur.m.results[i].label}${cur.m.results[i].reportOnly ? ` *(report only, ${cur.m.results[i].reportOnly})*` : ''} | ${runs.map((r) => `${lab(r.m.results[i])}: ${r.m.results[i].value}`).join(' | ')} |`);
}
line(`| **Targets passed** | ${runs.map((r) => `**${r.m.passed} of ${r.m.total}**`).join(' | ')} |`);
line();
line('Notes on how each target is measured (sensible bot unless it says random):');
line();
for (const r of cur.m.results) if (r.detail) line(`- ${r.label.split(':')[0]}: ${r.detail}`);
line();

line('## The candidate sets in plain words');
line();
line('Each set changes only numbers already in `src/dynasty/data.js`. All keep your calls: house dominance 75%, children bonding as they grow up, off-house births report only.');
line();
const say = {
  'A. More children': 'Married couples have further children more often (30% a year, at least 5 years apart). Children who grow up together build bond 0.4 a year. Growing close at bond 4.',
  'B. Fewer children': 'Further children are rare (10% a year, 5 years apart), so most births come from new pairings. Childhood bond 0.3 a year. Fewer dual-domain children (4%).',
  'C. Old blood resurfaces': 'One in five starting people hides a different gift, so off-house children turn up even in same-house pairings. Further children 15% a year, 3 years apart. Childhood bond 0.3 a year.',
};
for (const r of runs.slice(1)) {
  line(`- **${r.name}** (${r.m.passed} of ${r.m.total}). ${say[r.name] ?? ''}`);
  line(`  Numbers: \`${r.tune}\``);
}
line();

line('## Other numbers worth watching (current numbers)');
line();
const s = cur.sensible;
line(`- Births per era: ${cur.m.extra.birthsPerEra.toFixed(1)}. Recruits arrive only when the roster is short.`);
line(`- "Growing close" cards where the younger partner is 20 or under (children who grew up together and paired soon after 18): ${cur.m.extra.pairedYoungPct.toFixed(0)}%.`);
line(`- Adult milestone cards that waited a year because the year was full: ${avg(s.map((m) => m.deferred)).toFixed(2)} per era.`);
line(`- Squad strength (sensible / random, a rough sum the bots use): year 1 ${avg(s.map((m) => m.squadPower[0])).toFixed(0)} / ${avg(cur.random.map((m) => m.squadPower[0])).toFixed(0)}, year ${YEARS} ${avg(s.map((m) => m.squadPower[YEARS - 1])).toFixed(0)} / ${avg(cur.random.map((m) => m.squadPower[YEARS - 1])).toFixed(0)}. The gap is lineup choice (the random bot fields weak or ageing fighters) plus class and growth picks.`);
const cardYears = Array.from({ length: BASE.era.years }, (_, y) => avg(s.map((m) => m.cardsPerYear[y])).toFixed(1));
line(`- Cards before the lineup, by year: ${cardYears.join(', ')}.`);
line();

// M1: the party battle, current numbers.
{
  const r = cur.random;
  const D = BASE.battle;
  const T = BASE.ui.time;
  line('## The battle (manual party battle, M1; played here by the bots, current numbers)');
  line();
  line(`The pitch's "Manual combat test" (see DECISIONS.md, "The party battle"). Turn order by Finesse; on a fighter's turn an action (basic attack, discipline ability, gift ability, class active) and a target; a shared pool of points (starts ${D.points.start}, caps ${D.points.cap}; a basic attack adds 1, an ability spends 1); foes show whom they will attack next. Each ordinary year: ${D.enemies.countMin} to ${D.enemies.countMax} foes whose health and attack grow ${(D.enemies.growth * 100).toFixed(1)}% a year and roll up to ±${(D.enemies.threatSpread * 100).toFixed(0)}%. Year ${YEARS}: the boss and ${D.boss.adds} lesser foes; every ${D.boss.heavyEvery}rd boss turn is a heavy attack (x${D.boss.heavyMult}), announced the turn before. A fight ends when one side is gone (the squad never withdraws). A lost battle gives no Spoils card; Downed cards still come. Here the sensible and random bots play every action; Brian plays them by hand once the battle screen (M2) is built.`);
  line();
  const byYear = (ms) => Array.from({ length: YEARS }, (_, y) => Math.round(100 * avg(ms.map((m) => (m.wins[y] ? 1 : 0)))));
  line(`Win rate by year (year ${YEARS} is the boss):`);
  line();
  line(`| Bot | ${Array.from({ length: YEARS }, (_, y) => y + 1).join(' | ')} |`);
  line(`|---|${Array.from({ length: YEARS }, () => '---').join('|')}|`);
  line(`| Sensible | ${byYear(s).map((v) => `${v}%`).join(' | ')} |`);
  line(`| Random | ${byYear(r).map((v) => `${v}%`).join(' | ')} |`);
  line();
  const fmS = fightMinutes(s);
  const fmR = fightMinutes(r);
  const per = (fm, boss, k) => avg(fm.fights.filter((f) => !!f.boss === boss).map((f) => f[k]));
  line(`Fight length (turn-time estimate: ${T.fighterTurn} s a fighter action, ${T.foeTurn} s a foe turn) *(my call)*:`);
  line();
  line('| | Ordinary year, sensible | Boss, sensible | Ordinary year, random | Boss, random |');
  line('|---|---|---|---|---|');
  line(`| Minutes (average; 10th-90th percentile) | ${fmS.ordinary.avg.toFixed(1)} (${fmS.ordinary.p10.toFixed(1)}-${fmS.ordinary.p90.toFixed(1)}) | ${fmS.boss.avg.toFixed(1)} (${fmS.boss.p10.toFixed(1)}-${fmS.boss.p90.toFixed(1)}) | ${fmR.ordinary.avg.toFixed(1)} | ${fmR.boss.avg.toFixed(1)} |`);
  line(`| Rounds | ${per(fmS, false, 'rounds').toFixed(1)} | ${per(fmS, true, 'rounds').toFixed(1)} | ${per(fmR, false, 'rounds').toFixed(1)} | ${per(fmR, true, 'rounds').toFixed(1)} |`);
  line(`| Fighter actions (player decisions) | ${per(fmS, false, 'fighterTurns').toFixed(1)} | ${per(fmS, true, 'fighterTurns').toFixed(1)} | ${per(fmR, false, 'fighterTurns').toFixed(1)} | ${per(fmR, true, 'fighterTurns').toFixed(1)} |`);
  line(`| Foe turns | ${per(fmS, false, 'foeTurns').toFixed(1)} | ${per(fmS, true, 'foeTurns').toFixed(1)} | ${per(fmR, false, 'foeTurns').toFixed(1)} | ${per(fmR, true, 'foeTurns').toFixed(1)} |`);
  line();
  line(`- Obvious choices *(my call, how it is measured)*: the sensible bot scores every legal action at its best target (expected damage, kills, freezes, useful healing and Shield against the foes' shown intents, and the point it gains or spends). A turn counts as obvious when only one action is legal (no points, so only the basic attack) or the best action scores at least ${(BASE.bots.obviousMargin * 100).toFixed(0)}% more than the next best. **${obv.pct.toFixed(0)}% of its ${obv.turns} battle turns were obvious** (${obv.onlyOnePct.toFixed(0)}% had only the basic attack). This is the bot's view, not a player's; the pitch asks Brian to count the obvious turns when he plays.`);
  const downs = (ms, boss) => avg(ms.flatMap((m) => (boss ? [m.downs.at(-1)] : m.downs.slice(0, -1))));
  line(`- Fighters downed per battle: sensible ${downs(s).toFixed(2)} in years 1-${YEARS - 1} and ${downs(s, true).toFixed(2)} in the boss fight; random ${downs(r).toFixed(2)} and ${downs(r, true).toFixed(2)}.`);
  line(`- Deaths (third time downed) per era: sensible ${cur.m.extra.deathsSensible.toFixed(2)}, random ${cur.m.extra.deathsRandom.toFixed(2)}.`);
  const dS = deedTraitPct(BASE, s);
  const dR = deedTraitPct(BASE, r);
  const tn = (k) => BASE.content.TRAITS[k].name;
  line(`- Deed traits: % of eras in which someone earned it (sensible / random): ${Object.keys(dS).sort((a, b) => dS[a] - dS[b]).map((k) => `${tn(k)} ${dS[k].toFixed(0)}% / ${dR[k].toFixed(0)}%`).join(', ')}.`);
  const deedsPerEra = (ms) => avg(ms.map((m) => Object.entries(m.deedsEarned ?? {}).filter(([k]) => k !== 'scarred').reduce((a, [, n]) => a + n, 0)));
  line(`- Deed traits earned per era (all fighters, Scarred not counted): sensible ${deedsPerEra(s).toFixed(1)}, random ${deedsPerEra(r).toFixed(1)}.`);
  line();
  const play = classShares(BASE, [...s, ...r], 'classesInPlay');
  const all = new Map(classShares(BASE, [...s, ...r], 'classes').map((c) => [c.name, c]));
  const sens = new Map(classShares(BASE, s, 'classesInPlay').map((c) => [c.name, c]));
  line('Damage share by class: the average share of its squad\'s damage a fighter of that class deals in a battle (an even split of five is 20%), both bots pooled. "Picked in play" counts fighters whose class was chosen during the era (the target); "all" adds the starting fighters, whose classes and earlier cards are filled in by the setup; "sensible" is the sensible bot alone (picked in play). Actions per battle: how often a fighter of that class takes each action (basic attack, discipline ability, gift ability, class active), both bots pooled. Dual-domain fighters are left out of the table.');
  line();
  line('| Class | Share, picked in play | Share, all | Share, sensible | Battles (in play) | Basic / discipline / gift / active per battle | Kills per battle |');
  line('|---|---|---|---|---|---|---|');
  for (const c of play.filter((x) => !x.dual)) line(`| ${c.name} | ${c.share.toFixed(1)}% | ${all.get(c.name)?.share.toFixed(1) ?? '-'}% | ${sens.get(c.name) ? `${sens.get(c.name).share.toFixed(1)}% (${sens.get(c.name).fights})` : '-'} | ${c.fights} | ${['basic', 'discipline', 'gift', 'active'].map((k) => c.uses[k].toFixed(1)).join(' / ')} | ${c.kills.toFixed(2)} |`);
  line();
  const startOnly = [...all.values()].filter((c) => !c.dual && all.get(c.name).share > BASE.targets.classDamageShare.max);
  if (startOnly.length) line(`Over ${BASE.targets.classDamageShare.max}% when starting fighters count: ${startOnly.map((c) => `${c.name} ${c.share.toFixed(0)}%`).join(', ')}. That comes from the setup's backfilled cards (Garrick, the starting Berserker, begins with about +35 Might from a training card at every Seasoned age), not from the class.`);
  line();
  // A sample fight in words: seed 1, sensible bot, the first fight with a down (else year 1), and the boss.
  const st = newEra(BASE, 1);
  const reps = [];
  let last = null;
  while (!st.over) {
    choose(BASE, st, BOTS.sensible(BASE, st));
    if (st.lastBattle && st.lastBattle !== last) reps.push((last = st.lastBattle));
  }
  const sample = reps.find((x) => !x.boss && x.events.some((e) => e.type === 'down')) ?? reps[0];
  line(`Sample fight log (seed 1, sensible bot, year ${sample.year}: the first ordinary fight with a down), every action as the log gives it:`);
  line();
  for (const w of sample.log) line(`> ${w}  `);
  line();
  line('The same fight as the report the cards read:');
  line();
  for (const w of battleWords(BASE, sample)) line(`> ${w}  `);
  line();
  const bossRep = reps.find((x) => x.boss);
  if (bossRep) {
    line(`The boss fight of the same era (year ${bossRep.year}, ${bossRep.win ? 'won' : 'lost'}):`);
    line();
    for (const w of bossRep.log) line(`> ${w}  `);
    line();
  }
}

line('## How long a year takes (reading-time estimate)');
line();
const T = BASE.ui.time;
line(`*(my call)* Seconds per screen from \`ui.time\` in data.js: a card ${T.card} s (the pitch: "about ten seconds"), a Continue-only card ${T.noPick} s, the class card ${T.classCard} s, plus ${T.reveal} s for the reveal beat on The gift wakes and Coming of age, the lineup ${T.lineup} s, the battle report ${T.report} s. Summed over the cards each year actually showed in 200 sensible-bot eras.`);
line();
line(`- Average year: ${yt.avg.toFixed(0)} s (target 60-90 s, Brian 2026-12-06). 10% of years take ${yt.p10} s or less, 10% take ${yt.p90} s or more; the longest ${yt.max} s.`);
line(`- A whole ${YEARS}-year era's cards: about ${yt.era.toFixed(0)} minutes. With the fights (turn-time estimate) a year takes about ${fy.avg.toFixed(1)} minutes (10% of years ${fy.p10.toFixed(1)} or less, 10% ${fy.p90.toFixed(1)} or more) and the era about ${fy.era.toFixed(0)} minutes (the pitch's manual combat test: "about an hour").`);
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
line(`- Boss wins across the ${BASE.longRunYears / BASE.era.bossEvery} eras (sensible): ${Array.from({ length: BASE.longRunYears / BASE.era.bossEvery }, (_, e) => `era ${e + 1} ${Math.round(100 * avg(longRuns.map((m) => (m.bosses?.[e] ? 1 : 0))))}%`).join(', ')}. Later eras use a placeholder step-up (\`era.eraStep\`).`);
line();
line(`Run time ${((Date.now() - t0) / 1000).toFixed(0)} s.`);

writeFileSync('BALANCE.md', out.join('\n') + '\n');
console.log(out.slice(0, 12).join('\n'));
console.log('\n(full report in BALANCE.md)');
