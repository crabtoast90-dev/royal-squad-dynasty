# Balance report: the eight-year era

Written by `npm run sim` on 2026-12-23 06:34 UTC from 1000 seeded eras per player. Do not edit by hand. The 20-year prototype's report is in BALANCE-20-YEARS.md.

"Sensible" is a simple scripted player that fields its strongest five, puts them in the row their class wants and picks good unlocks. "Random" picks everything at random within the rules.

## Headline

- **The current numbers pass 7 of 8 targets. A sensible player beats the boss 60% of the time and a random one 24%; a sensible player wins 86% of normal years.**
- Fails: Reactions per fight near 7 at three enemies (within 40%) (12.7).
- Same seed and same picks give the same era: yes.

## The targets

| Target | Result | Pass |
|---|---|---|
| A sensible player beats the year-8 boss 50% to 70% of the time | 60% | yes |
| A random player beats it under 25% of the time | 24% | yes |
| A sensible player wins a normal year's fight 75% to 90% of the time | 86% | yes |
| Every character gets at least one action unlock, in at least 90% of runs | 98% | yes |
| An era takes 25 to 40 minutes | about 32 minutes | yes |
| Reactions per fight near 7 at three enemies (within 40%) | 12.7 | **NO** |
| Reactions per fight near 16 at six enemies (within 40%) | 17.0 | yes |
| At least two children come of age | 3.0 on average, never fewer than 3 | yes |

## Year by year

| | Year 1 | 2 | 3 | 4 | 5 | 6 | 7 | Boss |
|---|---|---|---|---|---|---|---|---|
| Enemies | 3 | 3 | 4 | 4 | 5 | 5 | 6 | 6 |
| Sensible wins | 94% | 96% | 91% | 85% | 82% | 86% | 71% | 60% |
| Random wins | 85% | 85% | 69% | 75% | 47% | 64% | 52% | 24% |
| Reactions fired (sensible, both sides) | 13.3 | 12.0 | 15.2 | 14.3 | 14.8 | 15.6 | 17.7 | 16.4 |
| Reactions that killed or saved someone (yours) | 1.0 | 0.9 | 1.1 | 1.4 | 1.5 | 1.3 | 1.1 | 1.7 |
| Your fighters who fell | 0.8 | 0.5 | 1.2 | 1.6 | 1.6 | 1.4 | 2.1 | 2.8 |

The combat prototype averaged about 7 reactions at 3 against 3 and 16 at 6 against 6, with a 50% chance and every unit carrying all three. Here they always fire, but most units have fewer, and it is five of yours against three to six.

## Growth

- Actions unlocked on growth cards per era: 12.0. Children who come of age and get a class: 3.0.
- When the owner of a new action fights that year, the action fires 74% of the time (sensible player).
- Fighters who die in an era: 0.2 (sensible), 0.6 (random). Cards per year: 4.5.
- Deed traits earned per era (sensible): Scarred 7.4, Veteran 6.6, Avenger 2.1, Savior 1.5, Giantslayer 0.6, Untouched 0.5, Last standing 0.2.

## How long an era takes

About 32 minutes: 15.6 minutes of watching the eight fights at normal speed (from the length measured on the real screen), and the rest an estimate: 45 seconds a year on setup, 15 on the results, 10 a card and 25 on a class card.

## Candidate sets

All three change only the enemies of years 1 and 2, to bring their reactions down towards 7. A: those enemies know no Reactions, so only yours fire. B: they have less health and hit harder, so the fight is shorter. C: both.

| | Current | A. Quiet enemies | B. Quicker, sharper fights | C. Both |
|---|---|---|---|---|
| A sensible player beats the year-8 boss 50% to 70% of the time | 60% | 60% | 60% | 58% |
| A random player beats it under 25% of the time | 24% | 21% | 23% | 19% |
| A sensible player wins a normal year's fight 75% to 90% of the time | 86% | 87% | 87% | 87% |
| Every character gets at least one action unlock, in at least 90% of runs | 98% | 98% | 97% | 97% |
| An era takes 25 to 40 minutes | about 32 minutes | about 32 minutes | about 31 minutes | about 31 minutes |
| Reactions per fight near 7 at three enemies (within 40%) | 12.7 **NO** | 8.9 | 9.3 | 7.5 |
| Reactions per fight near 16 at six enemies (within 40%) | 17.0 | 17.1 | 17.1 | 17.1 |
| At least two children come of age | 3.0 on average, never fewer than 3 | 3.0 on average, never fewer than 3 | 3.0 on average, never fewer than 3 | 3.0 on average, never fewer than 3 |
