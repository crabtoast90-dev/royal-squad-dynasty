// npm run sim: the eight-year era, 1000 seeded eras per bot, against Brian's targets (era8.js), written to BALANCE.md.
//   npm run sim -- --tune=real.foes.health.8:110   try numbers by name (prints only)
//   npm run sim -- --old                           the 20-year prototype's report, in BALANCE-20-YEARS.md
import { writeFileSync } from 'node:fs';
import { ERA8 } from '../src/dynasty/era8.js';
import { playEra, eraDigest } from '../src/dynasty/sim.js';
import { BOTS } from '../src/dynasty/bots.js';
import { applyTune } from '../src/tune.js';

const TUNE = process.argv.find((a) => a.startsWith('--tune='))?.slice(7), N = ERA8.simEras;
const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1), f1 = (x) => x.toFixed(1), pc = (x) => `${Math.round(100 * x)}%`;
const years = [0, 1, 2, 3, 4, 5, 6, 7];

function run(data, bot) {
  const eras = Array.from({ length: N }, (_, i) => playEra(data, i + 1, BOTS[bot], { quiet: true })), M = eras.map((s) => s.metrics), yr = (f) => years.map((y) => avg(M.map((m) => f(m, y))));
  const fresh = M.flatMap((m) => m.fresh.filter((x) => !x.first)), T = data.ui.time, NOPICK = new Set(['wedorparted', 'downed']);
  // Everyone who could have learned: joined the fighters at some point and had not stepped down before their first growth moment.
  const all = eras.map((s) => s.people.filter((p) => p.known && !['p1', 'p2'].includes(p.id)).every((p) => s.metrics.unlocks[p.id]));
  const cards = eras.map((s) => s.cardLog.reduce((a, c) => a + (NOPICK.has(c.type) ? T.noPick : c.type === 'comingofage' ? T.classCard + T.reveal : T.card + (c.type === 'giftwakes' ? T.reveal : 0)), 0));
  const fightSecs = M.map((m) => m.squads.reduce((a, q, y) => a + T.fight + q.acts * T.act + m.reactions[y] * T.react, 0));
  return {
    boss: avg(M.map((m) => +!!m.boss)), yearly: avg(M.flatMap((m) => m.wins.slice(0, 7).map(Number))), win: yr((m, y) => +m.wins[y]), react: yr((m, y) => m.reactions[y]), ally: yr((m, y) => m.squads[y].react[0] / m.squads[y].mine), enemy: yr((m, y) => m.squads[y].react[1] / m.squads[y].theirs), turned: yr((m, y) => m.turned[y]), fell: yr((m, y) => m.squads[y].fell),
    size: Object.fromEntries([2, 3, 4, 5, 6].map((n) => { const f = M.flatMap((m) => m.squads.map((q, y) => ({ y, n: q.theirs, w: +m.wins[y] }))), of = f.filter((x) => x.n === n), b = of.filter((x) => x.y === 7); return [n, { share: of.length / f.length, win: avg(of.filter((x) => x.y > 1 && x.y < 7).map((x) => x.w)), boss: b.length ? avg(b.map((x) => x.w)) : null }]; })),
    all: avg(all.map(Number)), perEra: avg(M.map((m) => Object.values(m.unlocks).flat().filter((k) => k !== 'class').length)), fired: avg(fresh.map((x) => +x.fired)),
    coa: avg(M.map((m) => m.comingOfAge.length)), coaMin: Math.min(...M.map((m) => m.comingOfAge.length)), deaths: avg(M.map((m) => m.deaths.length)), cards: avg(M.flatMap((m) => m.cardsPerYear)),
    fight: avg(fightSecs) / 60, minutes: (avg(fightSecs) + avg(cards) + 8 * (T.setup + T.report)) / 60,
    deeds: M.reduce((d, m) => { for (const [k, v] of Object.entries(m.deedsEarned)) d[k] = (d[k] ?? 0) + v / N; return d; }, {}),
  };
}
function targets(data, S, R) {
  const t = data.targets, near = (x, a) => x >= a * 0.8 && x <= a * 1.2;
  return [
    ['A sensible player beats the year-8 boss 50% to 70% of the time', S.boss * 100 >= t.bossWinSensible.min && S.boss * 100 <= t.bossWinSensible.max, pc(S.boss)],
    ['A random player beats it under 25% of the time', R.boss * 100 < t.bossWinRandom.max, pc(R.boss)],
    ["A sensible player wins a normal year's fight 75% to 90% of the time", S.yearly * 100 >= t.yearlyWin.sensibleMin && S.yearly * 100 <= t.yearlyWin.sensibleMax, pc(S.yearly)],
    ['Every character gets at least one action unlock, in at least 90% of runs', S.all * 100 >= t.unlockRuns, pc(S.all)],
    ['An era takes 25 to 40 minutes', S.minutes >= t.eraMinutes.min && S.minutes <= t.eraMinutes.max, `about ${Math.round(S.minutes)} minutes`],
    ['About 1.5 reactions for each of your fighters per fight (within 20%)', near(avg(S.ally), t.reactions.ally), avg(S.ally).toFixed(2)],
    ['About 0.5 reactions for each enemy per fight (within 20%)', near(avg(S.enemy), t.reactions.enemy), avg(S.enemy).toFixed(2)],
    ['At least two children come of age', S.coaMin >= 2, `${f1(S.coa)} on average, never fewer than ${S.coaMin}`],
  ];
}
const D = applyTune(ERA8, TUNE), S = run(D, 'sensible'), R = run(D, 'random'), T = targets(D, S, R), out = [], p = (...l) => out.push(...l);
const same = [1, 2, 3].every((i) => eraDigest(playEra(D, i, BOTS.sensible)) === eraDigest(playEra(D, i, BOTS.sensible)));
const sets = Object.entries(ERA8.candidates).map(([name, tune]) => { const d = applyTune(D, tune), s = run(d, 'sensible'), r = run(d, 'random'); return { name, tune, s, r, t: targets(d, s, r) }; });
const head = `The current numbers pass ${T.filter((x) => x[1]).length} of ${T.length} targets. A sensible player beats the boss ${pc(S.boss)} of the time and a random one ${pc(R.boss)}; a sensible player wins ${pc(S.yearly)} of normal years.`;
p('# Balance report: the eight-year era', '', `Written by \`npm run sim\` on ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC from ${N} seeded eras per player${TUNE ? `, with --tune=${TUNE}` : ''}. Do not edit by hand. The 20-year prototype's report is in BALANCE-20-YEARS.md.`, '');
p('"Sensible" is a simple scripted player that fields its strongest, puts them in the row their class wants and picks good unlocks. "Random" picks everything at random within the rules.', '');
p('## Headline', '', `- **${head}**`, ...T.filter((x) => !x[1]).map((x) => `- Fails: ${x[0]} (${x[2]}).`), `- Same seed and same picks give the same era: ${same ? 'yes' : 'NO'}.`, '');
p('## The targets', '', '| Target | Result | Pass |', '|---|---|---|', ...T.map((x) => `| ${x[0]} | ${x[2]} | ${x[1] ? 'yes' : '**NO**'} |`), '');
const row = (n, a, f) => `| ${n} | ${a.map(f).join(' | ')} |`;
p('## Year by year', '', '| | Year 1 | 2 | 3 | 4 | 5 | 6 | 7 | Boss |', '|---|---|---|---|---|---|---|---|---|', row('Fighters a side (any of)', years, (y) => [...new Set(D.real.foes.sizes[y + 1])].join(', ')), row('Sensible wins', S.win, pc), row('Random wins', R.win, pc), row('Reactions for each of your fighters', S.ally, f1), row('Reactions for each enemy', S.enemy, f1), row('Reactions that killed or saved someone (yours)', S.turned, f1), row('Your fighters who fell', S.fell, f1), '');
p('Reactions have a 50% chance to trigger. The combat prototype, with the same 50%, averaged about 7 a fight at 3 against 3 and 16 at 6 against 6.', '');
p('## By the size of the fight', '', '| Fighters a side | Fights (sensible) | Sensible wins, years 3 to 7 | Random wins, years 3 to 7 | Sensible beats the boss |', '|---|---|---|---|---|', ...[2, 3, 4, 5, 6].map((n) => `| ${n} | ${pc(S.size[n].share)} | ${pc(S.size[n].win)} | ${pc(R.size[n].win)} | ${S.size[n].boss === null ? '-' : pc(S.size[n].boss)} |`), '');
p('## Growth', '', `- Actions unlocked on growth cards per era: ${f1(S.perEra)}. Children who come of age and get a class: ${f1(S.coa)}.`, `- When the owner of a new action fights that year, the action fires ${pc(S.fired)} of the time (sensible player).`, `- Fighters who die in an era: ${f1(S.deaths)} (sensible), ${f1(R.deaths)} (random). Cards per year: ${f1(S.cards)}.`, `- Deed traits earned per era (sensible): ${Object.entries(S.deeds).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${ERA8.content.TRAITS[k]?.name ?? k} ${f1(v)}`).join(', ')}.`, '');
p('## How long an era takes', '', `About ${Math.round(S.minutes)} minutes: ${f1(S.fight)} minutes of watching the eight fights at normal speed (from the length measured on the real screen), and the rest an estimate: ${D.ui.time.setup} seconds a year on setup, ${D.ui.time.report} on the results, ${D.ui.time.card} a card and ${D.ui.time.classCard} on a class card.`, '');
if (sets.length) p('## Candidate sets', '', 'Three ways to put the failing target right.', '', '| | Current | ' + sets.map((x) => x.name).join(' | ') + ' |', `|---|---|${sets.map(() => '---|').join('')}`, ...T.map((x, i) => `| ${x[0]} | ${x[2]}${x[1] ? '' : ' **NO**'} | ${sets.map((c) => `${c.t[i][2]}${c.t[i][1] ? '' : ' **NO**'}`).join(' | ')} |`), '');
if (!TUNE) writeFileSync('BALANCE.md', out.join('\n'));
console.log(TUNE ? out.join('\n') : `${head}\n${T.map((x) => `${x[1] ? 'pass' : 'FAIL'}  ${x[0]}: ${x[2]}`).join('\n')}`);
