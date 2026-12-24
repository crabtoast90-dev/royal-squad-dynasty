// npm run sim: the eight-year era, 1000 seeded eras per bot, against Brian's targets (era8.js), written to BALANCE.md.
//   npm run sim -- --tune=real.foes.health.8:110   try numbers by name (prints only)
//   npm run sim -- --old                           the 20-year prototype's report, in BALANCE-20-YEARS.md
import { execFile } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fingerprint } from './depth-key.mjs';
import { ERA8 } from '../src/dynasty/era8.js';
import { playEra, eraDigest } from '../src/dynasty/sim.js';
import { BOTS } from '../src/dynasty/bots.js';
import { applyTune } from '../src/tune.js';
import { letter } from '../src/dynasty/people.js';

const TUNE = process.argv.find((a) => a.startsWith('--tune='))?.slice(7), N = ERA8.simEras;
const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1), f1 = (x) => x.toFixed(1), pc = (x) => `${Math.round(100 * x)}%`;
const PER = ERA8.era.bossEvery, ERAS = ERA8.era.years / PER, years = Array.from({ length: ERA8.era.years }, (_, y) => y), isBoss = (y) => y % PER === PER - 1, normal = (w) => w.filter((_, y) => !isBoss(y));

function run(data, bot) {
  const eras = Array.from({ length: N }, (_, i) => playEra(data, i + 1, BOTS[bot], { quiet: true })), M = eras.map((s) => s.metrics), yr = (f) => years.map((y) => avg(M.map((m) => f(m, y))));
  const fresh = M.flatMap((m) => m.fresh.filter((x) => !x.first)), T = data.ui.time, NOPICK = new Set(['wedorparted', 'downed']);
  // Everyone who could have learned: joined the fighters at some point and had not stepped down before their first growth moment.
  const all = eras.map((s) => s.people.filter((p) => p.known && !['p1', 'p2'].includes(p.id)).every((p) => s.metrics.unlocks[p.id]));
  const cards = eras.map((s) => s.cardLog.reduce((a, c) => a + (NOPICK.has(c.type) ? T.noPick : c.type === 'comingofage' ? T.classCard + T.reveal : T.card + (c.type === 'giftwakes' ? T.reveal : 0)), 0));
  const fightSecs = M.map((m) => m.squads.reduce((a, q, y) => a + T.fight + q.acts * T.act + m.reactions[y] * T.react, 0));
  return {
    bosses: Array.from({ length: ERAS }, (_, e) => avg(M.map((m) => +m.bosses[e]))), boss: avg(M.flatMap((m) => m.bosses.map(Number))), beaten: Array.from({ length: ERAS + 1 }, (_, n) => avg(M.map((m) => +(m.bosses.filter(Boolean).length === n)))), yearly: avg(M.flatMap((m) => normal(m.wins).map(Number))), yearlyBy: Array.from({ length: ERAS }, (_, e) => avg(M.flatMap((m) => m.wins.slice(e * PER, e * PER + PER - 1).map(Number)))), win: yr((m, y) => +m.wins[y]), react: yr((m, y) => m.reactions[y]), ally: yr((m, y) => m.squads[y].react[0] / m.squads[y].mine), enemy: yr((m, y) => m.squads[y].react[1] / m.squads[y].theirs), turned: yr((m, y) => m.turned[y]), fell: yr((m, y) => m.squads[y].fell),
    size: Object.fromEntries([2, 3, 4, 5, 6].map((n) => { const f = M.flatMap((m) => m.squads.map((q, y) => ({ y, n: q.theirs, w: +m.wins[y] }))), of = f.filter((x) => x.n === n), b = of.filter((x) => isBoss(x.y)); return [n, { share: of.length / f.length, win: avg(of.filter((x) => x.y > 1 && !isBoss(x.y)).map((x) => x.w)), boss: b.length ? avg(b.map((x) => x.w)) : null }]; })),
    all: avg(all.map(Number)), perEra: avg(M.map((m) => Object.values(m.unlocks).flat().filter((k) => k !== 'class').length)), fired: avg(fresh.map((x) => +x.fired)),
    coa: avg(M.map((m) => m.comingOfAge.length)), coaMin: Math.min(...M.map((m) => m.comingOfAge.length)), deaths: avg(M.map((m) => m.deaths.length)), cards: avg(M.flatMap((m) => m.cardsPerYear)),
    afterLoss: avg(M.flatMap((m) => m.wins.filter((_, y) => y && !isBoss(y) && !m.wins[y - 1]).map(Number))), shop: avg(M.filter((m) => m.wins.filter(Boolean).length > m.wins.length / 2).map((m) => m.bought.length / data.real.economy.shopYears.length / ERAS)),
    ...(() => { const kids = eras.flatMap((s) => s.people.filter((p) => p.bornYear >= 1 && s.people.some((o) => o.id === p.parents?.[0]))); return { births: kids.length, doubles: kids.filter((p) => p.signs.length > 1).length / (kids.length || 1), rare: ['common', 'rare', 'epic'].map((r) => kids.filter((p) => p.signs.some((x) => data.combat.signs[x].rarity === r)).length / (kids.length || 1)) }; })(),
    gold: avg(M.map((m) => m.gold.reduce((a, b) => a + b, 0))), pieces: avg(eras.map((s) => [...s.stash, ...s.people.flatMap((p) => p.gear ?? [])].length)), heir: avg(eras.map((s) => [...s.stash, ...s.people.flatMap((p) => p.gear ?? [])].filter((g) => g.heirloom).length)),
    fight: avg(fightSecs) / 60, minutes: (avg(fightSecs) + avg(cards) + data.era.years * (T.setup + T.report)) / 60 / ERAS,
    deeds: M.reduce((d, m) => { for (const [k, v] of Object.entries(m.deedsEarned)) d[k] = (d[k] ?? 0) + v / N; return d; }, {}),
  };
}
const DEEP = existsSync('balance-depth.json') ? JSON.parse(readFileSync('balance-depth.json', 'utf8')) : null, stale = DEEP && DEEP.key !== fingerprint();
const plus = (x) => `${x >= 0 ? '+' : ''}${x.toFixed(1)}`;
function targets(data, S, R, sq = DEEP?.sq) {
  const t = data.targets, near = (x, a) => x >= a * 0.8 && x <= a * 1.2, inn = (x, r) => x >= r.min && x <= r.max, out = [];
  if (sq) out.push([`Different squads: the simple answer ("the strongest who can fight, one in front") is best in at most one setup of three`, sq.same * 100 <= t.differentSquads, pc(sq.same)]);
  if (DEEP) { const up = DEEP.epic.map((x) => x.alone.sign - x.alone.none), b = DEEP.epic.filter((x) => x.build).map((x) => x.build), more = b.filter((x) => x.both - x.none > x.sign - x.none + (x.kit - x.none)).length;
    out.push(['An epic signature on a fielded adult is a clear step in win rate', avg(up) >= t.epic, `${plus(avg(up))} points on average (${plus(Math.min(...up))} to ${plus(Math.max(...up))})`]);
    out.push(['A build around it is worth more than its parts', avg(b.map((x) => x.both - x.sign - x.kit + x.none)) > 0, `${plus(avg(b.map((x) => x.both - x.none)))} points together, ${plus(avg(b.map((x) => x.sign + x.kit - 2 * x.none)))} for the parts added up (more in ${more} of ${b.length} builds)`]); }
  if (sq) { const f = Object.values(sq.foes).filter((x) => x.n), a = avg(f.map((x) => x.answer)), n = f.reduce((q, x) => q + x.bareN, 0), w = f.reduce((q, x) => q + (x.bare ?? 0) * x.bareN, 0) / n;
    out.push(['Fielding the right answer (half the squad) is worth about 20 points', inn(a, t.answer), `${Math.round(a)} points on average`]);
    out.push(['A family with no answer still wins at least 30% of those years', w >= t.bare, `${Math.round(w)}%`]); }
  out.push(['A sensible player wins 65% or more of the years after a loss', S.afterLoss * 100 >= t.afterLoss, pc(S.afterLoss)],
    ["A sensible player wins a normal year's fight 75% to 90% of the time", S.yearly * 100 >= t.yearlyWin.sensibleMin && S.yearly * 100 <= t.yearlyWin.sensibleMax, pc(S.yearly)],
    ['A sensible player beats the first boss 65% to 80% of the time and each later one 50% to 70%', S.bosses.every((b, i) => { const [lo, hi] = i ? [t.bossWinSensible.min, t.bossWinSensible.max] : t.bossWinSensible.first; return b * 100 >= lo && b * 100 <= hi; }), S.bosses.map(pc).join(', ')],
    ['A random player beats each under 25% of the time', R.bosses.every((b) => b * 100 < t.bossWinRandom.max), R.bosses.map(pc).join(', ')],
    ['About two shop pieces a visit for a player who has won most years', inn(S.shop, t.shop), S.shop.toFixed(1)],
    ['An era takes 30 to 40 minutes', Math.round(S.minutes) >= t.eraMinutes.min && S.minutes <= t.eraMinutes.max, `about ${Math.round(S.minutes)} minutes`],
    ['About 2% of births have two signatures', inn(100 * S.doubles, t.doubles), `${(100 * S.doubles).toFixed(1)}% of ${S.births}`]);
  return out;
}
const PART = process.argv.find((a) => a.startsWith('--part='))?.slice(7).split('|'); // one player's runs, in a process of its own
if (PART) { process.stdout.write(JSON.stringify(run(applyTune(applyTune(ERA8, PART[1]), PART[2]), PART[0]))); process.exit(0); }
const jobs = ['', ...Object.values(ERA8.candidates)].flatMap((c) => ['sensible', 'random'].map((b) => [b, TUNE ?? '', c].join('|'))), done = {};
await Promise.all([1, 2, 3, 4].map(async () => { for (let j; (j = jobs.shift()); ) done[j] = await new Promise((ok, no) => execFile('node', [process.argv[1], `--part=${j}`], { maxBuffer: 1e9 }, (e, o) => (e ? no(e) : ok(JSON.parse(o))))); }));
const got = (b, c = '') => done[[b, TUNE ?? '', c].join('|')];
const D = applyTune(ERA8, TUNE), S = got('sensible'), R = got('random'), T = targets(D, S, R), out = [], p = (...l) => out.push(...l);
const same = [1, 2, 3].every((i) => eraDigest(playEra(D, i, BOTS.sensible)) === eraDigest(playEra(D, i, BOTS.sensible)));
const sets = Object.entries(ERA8.candidates).map(([name, tune]) => { const d = applyTune(D, tune), s = got('sensible', tune), r = got('random', tune); return { name, tune, s, r, t: targets(d, s, r, DEEP?.sets[name]) }; });
const head = `The current numbers pass ${T.filter((x) => x[1]).length} of ${T.length} targets. A sensible player beats the four bosses ${S.bosses.map(pc).join(', ')} of the time and a random one ${R.bosses.map(pc).join(', ')}; a sensible player wins ${pc(S.yearly)} of normal years.`;
p('# Balance report: the eight-year era', '', `Written by \`npm run sim\` on ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC from ${N} seeded eras per player${TUNE ? `, with --tune=${TUNE}` : ''}. Do not edit by hand. The 20-year prototype's report is in BALANCE-20-YEARS.md.`, '');
p('"Sensible" is a simple scripted player that fields its strongest, puts them in the row their class wants and picks good unlocks. "Random" picks everything at random within the rules.', '');
p('## Headline', '', `- **${head}**`, ...T.filter((x) => !x[1]).map((x) => `- Fails: ${x[0]} (${x[2]}).`), `- Same seed and same picks give the same era: ${same ? 'yes' : 'NO'}.`, '');
p('## The targets', '', '| Target | Result | Pass |', '|---|---|---|', ...T.map((x) => `| ${x[0]} | ${x[2]} | ${x[1] ? 'yes' : '**NO**'} |`), '');
const row = (n, a, f) => `| ${n} | ${a.map(f).join(' | ')} |`;
for (let e = 0; e < ERAS; e++) { const ys = years.slice(e * PER, e * PER + PER);
  p(`## Era ${e + 1}, year by year`, '', `| | ${ys.map((y) => (isBoss(y) ? D.real.bosses[e + 1].name : `Year ${y + 1}`)).join(' | ')} |`, `|---|${ys.map(() => '---|').join('')}`, row('Fighters a side (any of)', ys, (y) => [...new Set((e && D.real.foes.later[y - e * PER + 1]) || D.real.foes.sizes[y - e * PER + 1])].join(', ')), row("The enemy's grade", ys, (y) => letter(D.ui.letters.rating, D.real.foes.grade[y + 1])), row('Sensible wins', ys.map((y) => S.win[y]), pc), row('Random wins', ys.map((y) => R.win[y]), pc), row('Reactions for each of your fighters', ys.map((y) => S.ally[y]), f1), row('Reactions for each enemy', ys.map((y) => S.enemy[y]), f1), row('Your fighters who fell', ys.map((y) => S.fell[y]), f1), ''); }
p(`A sensible player beats none, one, two, three or all four bosses in ${S.beaten.map(pc).join(', ')} of runs.`, '');
p('Reactions have a 50% chance to trigger. The combat prototype, with the same 50%, averaged about 7 a fight at 3 against 3 and 16 at 6 against 6.', '');
p('## By the size of the fight', '', '| Fighters a side | Fights (sensible) | Sensible wins, years 3 to 7 | Random wins, years 3 to 7 | Sensible beats the boss |', '|---|---|---|---|---|', ...[2, 3, 4, 5, 6].map((n) => `| ${n} | ${pc(S.size[n].share)} | ${pc(S.size[n].win)} | ${pc(R.size[n].win)} | ${S.size[n].boss === null ? '-' : pc(S.size[n].boss)} |`), '');
if (DEEP) {
  const F = Object.entries(DEEP.sq.foes);
  p('## Identity: does the year ask for a different squad?', '', `Measured by \`npm run depth\` (${DEEP.sq.n} squad screens, every squad the family could send, up to 120 fights each)${stale ? '. **THE NUMBERS HAVE CHANGED SINCE: run it again**' : ''}. The simple answer wins ${pc(DEEP.sq.simple)}, the best squad ${pc(DEEP.sq.best)}; where another squad is better, it is better by ${Math.round(100 * DEEP.sq.gap)} points.`, '', '| Enemy | The simple answer is best | An answer in half the squad is worth | Best squad with no answer at all wins |', '|---|---|---|---|', ...F.map(([id, x]) => `| ${D.real.identities[id].name} | ${pc(x.same)} | ${plus(x.answer)} points | ${x.bare === null ? '-' : `${Math.round(x.bare)}% (${x.bareN} screens had one)`} |`), '');
  p('## Signatures and builds', '', 'Win rate on the same fights without and with it, on one fielded adult. A build adds the matching actions and two pieces of equipment.', '', '| Epic signature | Without | With | Build: signature alone | Actions and equipment alone | Both |', '|---|---|---|---|---|---|', ...DEEP.epic.map((x) => `| ${D.combat.signs[x.id].name} | ${Math.round(x.alone.none)}% | ${plus(x.alone.sign - x.alone.none)} | ${x.build ? [x.build.sign, x.build.kit, x.build.both].map((v) => plus(v - x.build.none)).join(' | ') : '- | - | -'} |`), '');
}
p('## Gold and equipment', '', `- A sensible player earns ${Math.round(S.gold)} gold in the ${D.era.years} years and ends it with ${f1(S.pieces)} pieces, ${f1(S.heir)} of them heirlooms.`, `- Births: ${pc(S.rare[0])} carry a common signature, ${pc(S.rare[1])} a rare one, ${pc(S.rare[2])} an epic one; ${(100 * S.doubles).toFixed(1)}% carry two.`, '');
p('## Growth', '', `- Actions unlocked on growth cards in the ${D.era.years} years: ${f1(S.perEra)}. Children who come of age and get a class: ${f1(S.coa)}.`, `- When the owner of a new action fights that year, the action fires ${pc(S.fired)} of the time (sensible player).`, `- Fighters who die in the ${D.era.years} years: ${f1(S.deaths)} (sensible), ${f1(R.deaths)} (random). Cards per year: ${f1(S.cards)}.`, `- Deed traits earned (sensible): ${Object.entries(S.deeds).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${ERA8.content.TRAITS[k]?.name ?? k} ${f1(v)}`).join(', ')}.`, '');
p('## How long an era takes', '', `About ${Math.round(S.minutes)} minutes for eight years, so about ${f1(S.minutes * ERAS / 60)} hours for all ${D.era.years}: ${f1(S.fight)} minutes of watching the ${D.era.years} fights at normal speed (from the length measured on the real screen), and the rest an estimate: ${D.ui.time.setup} seconds a year on setup, ${D.ui.time.report} on the results, ${D.ui.time.card} a card and ${D.ui.time.classCard} on a class card.`, '');
if (sets.length) p('## Candidate sets', '', 'Three other ways to set the enemy, around the current numbers: tougher with softer hits, even less Health, or harder all round. The two signature lines were measured with the current numbers only, and the first line from about a third as many squad screens as the current numbers, so read small differences there as none.', '', '| | Current | ' + sets.map((x) => x.name).join(' | ') + ' |', `|---|---|${sets.map(() => '---|').join('')}`, ...T.map((x, i) => `| ${x[0]} | ${x[2]}${x[1] ? '' : ' **NO**'} | ${sets.map((c) => `${c.t[i][2]}${c.t[i][1] ? '' : ' **NO**'}`).join(' | ')} |`), '');
if (!TUNE) writeFileSync('BALANCE.md', out.join('\n'));
console.log(TUNE ? out.join('\n') : `${head}\n${T.map((x) => `${x[1] ? 'pass' : 'FAIL'}  ${x[0]}: ${x[2]}`).join('\n')}`);
