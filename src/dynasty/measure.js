// Measures many seeded eras against the targets in data.js. Used by npm run sim (BALANCE.md)
// and by the tuning search. Pure: no files, no clock.
import { playEra } from './sim.js';
import { BOTS } from './bots.js';

const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const pct = (n, d) => (100 * n) / (d || 1);

export function runMany(data, bot, n, first = 1, opts) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(playEra(data, first + i, BOTS[bot], opts).metrics);
  return out;
}

// Every target: { key, label, value (plain words), pass }.
export function measure(data, sensible, random) {
  const T = data.targets;
  const years = data.era.years;
  const all = (f) => sensible.flatMap(f);
  const res = [];
  const REPORT_ONLY = { offHouse: T.offHouseBirths.reportOnly };
  const add = (key, label, pass, value, detail) => res.push({ key, label, pass: REPORT_ONLY[key] ? true : pass, reportOnly: !!REPORT_ONLY[key], met: pass, value, detail });

  const cards = all((m) => m.cardsPerYear);
  const cardAvg = avg(cards);
  const cardMax = Math.max(...cards);
  const withAfter = avg(sensible.flatMap((m) => m.cardsPerYear.map((c, i) => c + (m.afterCardsPerYear[i] ?? 0))));
  add('cardsPerYear', `Cards per year: ${T.cardsPerYear.min} to ${T.cardsPerYear.max} on average, never more than ${T.cardsPerYear.hardMax}`,
    cardAvg >= T.cardsPerYear.min && cardAvg <= T.cardsPerYear.max && cardMax <= T.cardsPerYear.hardMax,
    `${cardAvg.toFixed(1)} on average, most in one year ${cardMax}`,
    `Counts the cards before the lineup (milestones and events). Adding the after-battle cards (Downed, Spoils) gives ${withAfter.toFixed(1)} a year. Years with 7: ${pct(cards.filter((c) => c >= 7).length, cards.length).toFixed(1)}%; years with 2 or fewer: ${pct(cards.filter((c) => c <= 2).length, cards.length).toFixed(0)}%.`);

  const coa = sensible.map((m) => m.comingOfAge.length);
  const coaEvery = years / avg(coa);
  add('comingOfAgeEvery', `A coming-of-age every ${T.comingOfAgeEvery.min} to ${T.comingOfAgeEvery.max} years`,
    coaEvery >= T.comingOfAgeEvery.min && coaEvery <= T.comingOfAgeEvery.max,
    `one every ${coaEvery.toFixed(1)} years (${avg(coa).toFixed(1)} per era)`,
    'Six of them are fixed by the starting roster (2 teenagers and 4 children all turn 16 inside the era); the rest are children bred in years 1-4.');

  const fs = all((m) => m.fightersPerYear);
  const full = pct(fs.filter((n) => n >= T.rosterFull.min).length, fs.length);
  const minF = Math.min(...fs);
  add('rosterFull', `${T.rosterFull.min} or 8 fighters in at least ${T.rosterFull.pctYears}% of years, never under ${T.rosterFull.never}`,
    full >= T.rosterFull.pctYears && minF >= T.rosterFull.never, `${full.toFixed(0)}% of years, fewest ever ${minF}`);

  const sd = all((m) => m.stepDowns);
  const sdAvg = avg(sd.map((x) => x.age));
  const sdYoung = pct(sd.filter((x) => x.age < 35).length, sd.length);
  add('stepDownAge', `Step-down age: average ${T.stepDownAge.avg} or older; under ${T.stepDownAge.under35Pct}% of step-downs before 35`,
    sdAvg >= T.stepDownAge.avg && sdYoung < T.stepDownAge.under35Pct, `average ${sdAvg.toFixed(1)}, ${sdYoung.toFixed(0)}% before 35`,
    `${avg(sensible.map((m) => m.stepDowns.length)).toFixed(1)} step-downs per era, ${pct(sd.filter((x) => x.why === 'hard stop').length, sd.length).toFixed(0)}% of them the hard stop at 60.`);

  const gc = sensible.map((m) => m.growingClose.length);
  const gcEvery = years / avg(gc);
  add('growingCloseEvery', `A "growing close" every ${T.growingCloseEvery.min} to ${T.growingCloseEvery.max} years`,
    gcEvery >= T.growingCloseEvery.min && gcEvery <= T.growingCloseEvery.max, `one every ${gcEvery.toFixed(1)} years (${avg(gc).toFixed(1)} per era)`);

  const el = all((m) => m.eligiblePairYears);
  const elPct = pct(el.filter(Boolean).length, el.length);
  add('eligiblePair', `An eligible pair exists in at least ${T.eligiblePairPctYears}% of years`, elPct >= T.eligiblePairPctYears, `${elPct.toFixed(0)}% of years`,
    'Eligible: a free man and woman on the fighter roster, both 18 or older, not closely related, never guided apart.');

  const ch = all((m) => m.childrenPerYear);
  const chIn = pct(ch.filter((n) => n >= T.children.min && n <= T.children.max).length, ch.length);
  add('children', `${T.children.min} to ${T.children.max} children on the roster at a time`, chIn >= 90, `${chIn.toFixed(0)}% of years in range (average ${avg(ch).toFixed(1)}, fewest ${Math.min(...ch)}, most ${Math.max(...ch)})`,
    '*(my call)* Passes when at least 90% of years are inside the range.');

  const Y = T.earlyHook.years;
  const hook = sensible.filter((m) => m.comingOfAge.some((y) => y <= Y) && m.growingClose.some((y) => y <= Y) && m.stepDowns.some((x) => x.year <= Y));
  const hookPct = pct(hook.length, sensible.length);
  add('earlyHook', `The early hook: a coming-of-age, a pairing and a step-down all in the first ${Y} years in at least ${T.earlyHook.pctRuns}% of runs`,
    hookPct >= T.earlyHook.pctRuns, `${hookPct.toFixed(0)}% of runs`,
    `Separately: coming-of-age ${pct(sensible.filter((m) => m.comingOfAge.some((y) => y <= Y)).length, sensible.length).toFixed(0)}%, "growing close" card ${pct(sensible.filter((m) => m.growingClose.some((y) => y <= Y)).length, sensible.length).toFixed(0)}%, step-down ${pct(sensible.filter((m) => m.stepDowns.some((x) => x.year <= Y)).length, sensible.length).toFixed(0)}%.`);

  const dom = all((m) => m.allDomainsYears);
  const domPct = pct(dom.filter(Boolean).length, dom.length);
  add('allDomains', `All four domains among the fighters in at least ${T.allDomainsPctYears}% of years`, domPct >= T.allDomainsPctYears, `${domPct.toFixed(0)}% of years`);

  const births = all((m) => m.births);
  const off = pct(births.filter((b) => b.offHouse).length, births.length);
  const dual = pct(births.filter((b) => b.dual).length, births.length);
  add('offHouse', `${T.offHouseBirths.min}% to ${T.offHouseBirths.max}% of births have a gift that differs from their house's founding gift`,
    off >= T.offHouseBirths.min && off <= T.offHouseBirths.max, `${off.toFixed(0)}% of ${births.length} births`);
  add('dual', `${T.dualBirths.min}% to ${T.dualBirths.max}% of births are dual-domain`, dual >= T.dualBirths.min && dual <= T.dualBirths.max, `${dual.toFixed(1)}%`);

  const bossS = pct(sensible.filter((m) => m.boss).length, sensible.length);
  const bossR = pct(random.filter((m) => m.boss).length, random.length);
  add('bossSensible', `Picks matter: the sensible bot beats the year-20 boss ${T.bossWinSensible.min}% to ${T.bossWinSensible.max}% of the time`,
    bossS >= T.bossWinSensible.min && bossS <= T.bossWinSensible.max, `${bossS.toFixed(0)}%`);
  add('bossRandom', `Picks matter: the random bot beats it under ${T.bossWinRandom.max}% of the time`, bossR < T.bossWinRandom.max, `${bossR.toFixed(0)}%`);

  const yearly = (ms) => pct(ms.flatMap((m) => m.wins.slice(0, -1)).filter(Boolean).length, ms.flatMap((m) => m.wins.slice(0, -1)).length);
  const extra = {
    yearlyWinSensible: yearly(sensible), yearlyWinRandom: yearly(random),
    deathsSensible: avg(sensible.map((m) => m.deaths.length)), deathsRandom: avg(random.map((m) => m.deaths.length)),
    birthsPerEra: avg(sensible.map((m) => m.births.length)),
  };
  const counted = res.filter((r) => !r.reportOnly);
  const pa = sensible.flatMap((m) => m.pairAges);
  extra.pairedYoungPct = pct(pa.filter((a) => a <= 20).length, pa.length);
  return { results: res, passed: counted.filter((r) => r.pass).length, total: counted.length, extra };
}

// Report only: how unevenly the sensible bot picks between a card's options (by option kind).
export function pickSpread(sensible) {
  const merged = {};
  for (const m of sensible) for (const [card, kinds] of Object.entries(m.picks)) for (const [k, r] of Object.entries(kinds)) {
    const t = ((merged[card] ??= {})[k] ??= { offered: 0, picked: 0 });
    t.offered += r.offered;
    t.picked += r.picked;
  }
  return merged;
}

// Report only: bloodline depth over a long campaign.
export function generations(longRuns) {
  return longRuns.map((m) => ({
    maxBorn: Math.max(0, ...m.births.map((b) => b.generation)),
    births: m.births.length,
  }));
}
