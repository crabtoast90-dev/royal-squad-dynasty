// Measures many seeded eras against the targets in data.js. Used by npm run sim (BALANCE.md)
// and by the tuning search. Pure: no files, no clock.
import { playEra, newEra, choose } from './sim.js';
import { BOTS, battleChoice } from './bots.js';

const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const pct = (n, d) => (100 * n) / (d || 1);

export function runMany(data, bot, n, first = 1, opts) {
  const out = [];
  for (let i = 0; i < n; i++) out.push((bot === 'sensible' ? playTallied(data, first + i, opts) : playEra(data, first + i, BOTS[bot], opts)).metrics);
  return out;
}

// The sensible bot's era, tallying how many of its battle turns had an obvious choice (the bot
// itself stays pure; the count lives in the era's metrics, which no rule reads).
export function playTallied(data, seed, opts) {
  const s = newEra(data, seed, opts);
  while (!s.over) {
    if (s.pending?.type === 'battle') {
      const r = battleChoice(data, s);
      const m = s.metrics.battleChoices;
      m.turns++;
      if (r.obvious) m.obvious++;
      if (r.onlyOne) m.onlyOne++;
      choose(data, s, r.choice);
    } else choose(data, s, BOTS.sensible(data, s));
  }
  return s;
}

// Every target: { key, label, value (plain words), pass }.
export function measure(data, sensible, random) {
  const T = data.targets;
  const years = data.era.years;
  const all = (f) => sensible.flatMap(f);
  const res = [];
  const REPORT_ONLY = { offHouse: 'Brian 2026-12-06', yearlyWin: 'report only' };
  if (!T.offHouseBirths.reportOnly) delete REPORT_ONLY.offHouse;
  if (!T.yearlyWin.reportOnly) delete REPORT_ONLY.yearlyWin;
  const add = (key, label, pass, value, detail) => res.push({ key, label, pass: REPORT_ONLY[key] ? true : pass, reportOnly: REPORT_ONLY[key] ?? false, met: pass, value, detail });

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
  const shortEras = pct(sensible.filter((m) => Math.min(...m.fightersPerYear) < T.rosterFull.never).length, sensible.length);
  add('rosterFull', `${T.rosterFull.min} or 8 fighters in at least ${T.rosterFull.pctYears}% of years; under ${T.rosterFull.never} in fewer than ${T.rosterFull.underPctEras}% of eras`,
    full >= T.rosterFull.pctYears && shortEras < T.rosterFull.underPctEras, `${full.toFixed(0)}% of years, under ${T.rosterFull.never} in ${shortEras.toFixed(1)}% of eras, fewest ever ${minF}`);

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
  add('bossSensible', `Picks matter: the sensible bot beats the year-${years} boss ${T.bossWinSensible.min}% to ${T.bossWinSensible.max}% of the time`,
    bossS >= T.bossWinSensible.min && bossS <= T.bossWinSensible.max, `${bossS.toFixed(0)}%`);
  add('bossRandom', `Picks matter: the random bot beats it under ${T.bossWinRandom.max}% of the time`, bossR < T.bossWinRandom.max, `${bossR.toFixed(0)}%`);

  // B1: the battle. Deed traits earned per era; class damage share; yearly win rate (proposal).
  const dt = deedTraitPct(data, sensible);
  const lowDeed = Object.entries(dt).sort((a, b) => a[1] - b[1]);
  const floor = (k) => T.deedTraitFloors?.[k] ?? T.deedTraitsPctEras;
  add('deedTraits', `Every deed trait (and Scarred) is earned by someone in at least ${T.deedTraitsPctEras}% of eras (${Object.entries(T.deedTraitFloors ?? {}).map(([k, v]) => `${data.content.TRAITS[k].name} ${v}%`).join(', ')})`, lowDeed.every(([k, v]) => v >= floor(k)),
    `rarest: ${lowDeed.slice(0, 2).map(([k, v]) => `${data.content.TRAITS[k].name} ${v.toFixed(0)}%`).join(', ')}`,
    `*(B1)* Share of eras in which at least one fighter earned it: ${lowDeed.map(([k, v]) => `${data.content.TRAITS[k].name} ${v.toFixed(0)}%`).join(', ')}.`);
  const cs = classShares(data, [...sensible, ...random], 'classesInPlay');
  const judged = cs.filter((c) => !c.dual && c.fights >= T.classDamageShare.minFights);
  const lo = judged.at(-1);
  const hi = judged[0];
  add('classShare', `Every class does ${T.classDamageShare.min}% to ${T.classDamageShare.max}% of its squad's damage on average (${T.classDamageShare.uncapped.join(', ')} may go higher)`,
    judged.length === 24 && judged.every((c) => c.share >= T.classDamageShare.min && (c.share <= T.classDamageShare.max || T.classDamageShare.uncapped.includes(c.name))),
    `${lo.name} ${lo.share.toFixed(0)}% to ${hi.name} ${hi.share.toFixed(0)}% (${judged.length} of 24 classes with ${T.classDamageShare.minFights}+ fights)`,
    `*(B1, my call)* Both bots, fighters whose class was picked during the era (starting fighters' classes and cards are filled in by the setup, so they are left out; see the battle section). An even split is 20%.`);
  const ys = (ms) => pct(ms.flatMap((m) => m.wins.slice(0, -1)).filter(Boolean).length, ms.flatMap((m) => m.wins.slice(0, -1)).length);
  const W = T.yearlyWin;
  add('yearlyWin', `Yearly battles (years 1-${years - 1}): the sensible bot wins ${W.sensibleMin}% to ${W.sensibleMax}%, the random bot under ${W.randomMax}%`,
    ys(sensible) >= W.sensibleMin && ys(sensible) <= W.sensibleMax && ys(random) < W.randomMax, `sensible ${ys(sensible).toFixed(0)}%, random ${ys(random).toFixed(0)}%`);

  // M1: how long fights take by the turn-time estimate (data.ui.time), sensible bot.
  const F = T.fightMinutes;
  const fm = fightMinutes(sensible);
  add('fightMinutes', `Fights take ${F.ordinaryMin} to ${F.ordinaryMax} minutes in an ordinary year and ${F.bossMin} to ${F.bossMax} for the boss (average, turn-time estimate)`,
    fm.ordinary.avg >= F.ordinaryMin && fm.ordinary.avg <= F.ordinaryMax && fm.boss.avg >= F.bossMin && fm.boss.avg <= F.bossMax,
    `ordinary ${fm.ordinary.avg.toFixed(1)} min (most ${fm.ordinary.p10.toFixed(1)}-${fm.ordinary.p90.toFixed(1)}), boss ${fm.boss.avg.toFixed(1)} min (most ${fm.boss.p10.toFixed(1)}-${fm.boss.p90.toFixed(1)})`,
    `*(M1, my call)* ${data.ui.time.fighterTurn} s per fighter action (pick an action, pick a target, see it land) and ${data.ui.time.foeTurn} s per foe turn, summed over each fight the sensible bot played. Brian measures the real times when he plays (PLAN M2).`);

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

// M1: fight length in minutes (turn-time estimate), ordinary years and the boss: average and the 10th / 90th percentile.
export function fightMinutes(ms) {
  const stats = (xs) => { const a = [...xs].sort((x, y) => x - y); return { avg: avg(a), p10: a[Math.floor(a.length * 0.1)] ?? 0, p90: a[Math.floor(a.length * 0.9)] ?? 0, n: a.length }; };
  const fs = ms.flatMap((m) => m.fights);
  return { ordinary: stats(fs.filter((f) => !f.boss).map((f) => f.minutes)), boss: stats(fs.filter((f) => f.boss).map((f) => f.minutes)), fights: fs };
}

// M1: the sensible bot's battle turns: how many had an obvious choice (bots.js battleChoice).
export function obviousShare(ms) {
  const t = ms.reduce((a, m) => ({ turns: a.turns + m.battleChoices.turns, obvious: a.obvious + m.battleChoices.obvious, onlyOne: a.onlyOne + m.battleChoices.onlyOne }), { turns: 0, obvious: 0, onlyOne: 0 });
  return { ...t, pct: pct(t.obvious, t.turns), onlyOnePct: pct(t.onlyOne, t.turns) };
}

// B1, report: % of eras in which someone earned each deed trait (and Scarred).
export function deedTraitPct(data, ms) {
  const keys = [...Object.entries(data.content.TRAITS).filter(([, t]) => t.deed).map(([k]) => k), 'scarred'];
  return Object.fromEntries(keys.map((k) => [k, pct(ms.filter((m) => m.deedsEarned?.[k]).length, ms.length)]));
}

// B1, report: each class's average share of its squad's damage, its active uses and kills per battle, highest share first.
export function classShares(data, ms, book = 'classes') {
  const t = {};
  for (const m of ms) for (const [k, c] of Object.entries(m[book] ?? {})) {
    const x = (t[k] ??= { fights: 0, share: 0, actives: 0, kills: 0, uses: { basic: 0, discipline: 0, gift: 0, active: 0 } });
    x.fights += c.fights; x.share += c.share; x.actives += c.actives; x.kills += c.kills;
    for (const u of Object.keys(x.uses)) x.uses[u] += c.uses?.[u] ?? 0;
  }
  return Object.entries(t).map(([name, x]) => ({ name, dual: name.includes(' / '), fights: x.fights, share: (100 * x.share) / x.fights, actives: x.actives / x.fights, kills: x.kills / x.fights, uses: Object.fromEntries(Object.entries(x.uses).map(([u, n]) => [u, n / x.fights])) }))
    .sort((a, b) => b.share - a.share);
}

// How long a year's cards take to play, by reading time (data.ui.time): each card the year showed,
// the lineup and the battle report, not the fight itself (fightMinutes has that). Returns seconds
// per year of one played era. *(my call)*
export function yearSeconds(data, s) {
  const T = data.ui.time;
  const NO_PICK = new Set(['wedorparted', 'downed']);
  const out = [];
  for (let y = 1; y <= s.years; y++) {
    let t = T.lineup + T.report;
    for (const c of s.cardLog) {
      if (c.year !== y) continue;
      if (NO_PICK.has(c.type)) t += T.noPick;
      else if (c.type === 'comingofage') t += T.classCard + T.reveal;
      else if (c.type === 'giftwakes') t += T.card + T.reveal;
      else t += T.card;
    }
    out.push(t);
  }
  return out;
}
