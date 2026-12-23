# Balance report: the eight-year era

Written by `npm run sim` on 2026-12-23 20:00 UTC from 1000 seeded eras per player. Do not edit by hand. The 20-year prototype's report is in BALANCE-20-YEARS.md.

"Sensible" is a simple scripted player that fields its strongest, puts them in the row their class wants and picks good unlocks. "Random" picks everything at random within the rules.

## Headline

- **The current numbers pass 4 of 8 targets. A sensible player beats the boss 97% of the time and a random one 54%; a sensible player wins 98% of normal years.**
- Fails: A sensible player beats the year-8 boss 50% to 70% of the time (97%).
- Fails: A random player beats it under 25% of the time (54%).
- Fails: A sensible player wins a normal year's fight 75% to 90% of the time (98%).
- Fails: Every character gets at least one action unlock, in at least 90% of runs (26%).
- Same seed and same picks give the same era: yes.

## The targets

| Target | Result | Pass |
|---|---|---|
| A sensible player beats the year-8 boss 50% to 70% of the time | 97% | **NO** |
| A random player beats it under 25% of the time | 54% | **NO** |
| A sensible player wins a normal year's fight 75% to 90% of the time | 98% | **NO** |
| Every character gets at least one action unlock, in at least 90% of runs | 26% | **NO** |
| An era takes 25 to 40 minutes | about 26 minutes | yes |
| About 1.5 reactions for each of your fighters per fight (within 20%) | 1.28 | yes |
| About 0.5 reactions for each enemy per fight (within 20%) | 0.44 | yes |
| At least two children come of age | 3.0 on average, never fewer than 3 | yes |

## Year by year

| | Year 1 | 2 | 3 | 4 | 5 | 6 | 7 | Boss |
|---|---|---|---|---|---|---|---|---|
| Fighters a side (any of) | 2, 3 | 3, 4 | 2, 3, 4, 5 | 3, 4, 5, 6 | 2, 4, 5, 6 | 3, 4, 5, 6 | 2, 3, 4, 5, 6 | 4, 5, 6 |
| Sensible wins | 97% | 99% | 97% | 99% | 98% | 97% | 98% | 97% |
| Random wins | 94% | 95% | 92% | 91% | 86% | 82% | 80% | 54% |
| Reactions for each of your fighters | 0.9 | 1.0 | 1.1 | 1.3 | 1.3 | 1.4 | 1.3 | 1.9 |
| Reactions for each enemy | 0.2 | 0.3 | 0.4 | 0.4 | 0.5 | 0.4 | 0.5 | 0.8 |
| Reactions that killed or saved someone (yours) | 0.5 | 0.8 | 0.6 | 0.9 | 0.9 | 0.9 | 0.7 | 1.4 |
| Your fighters who fell | 0.2 | 0.3 | 0.3 | 0.4 | 0.3 | 0.4 | 0.3 | 0.7 |

Reactions have a 50% chance to trigger. The combat prototype, with the same 50%, averaged about 7 a fight at 3 against 3 and 16 at 6 against 6.

## By the size of the fight

| Fighters a side | Fights (sensible) | Sensible wins, years 3 to 7 | Random wins, years 3 to 7 | Sensible beats the boss |
|---|---|---|---|---|
| 2 | 18% | 96% | 90% | - |
| 3 | 21% | 98% | 85% | - |
| 4 | 25% | 99% | 84% | 97% |
| 5 | 19% | 99% | 88% | 98% |
| 6 | 17% | 98% | 85% | 97% |

## Growth

- Actions unlocked on growth cards per era: 8.8. Children who come of age and get a class: 3.0.
- When the owner of a new action fights that year, the action fires 69% of the time (sensible player).
- Fighters who die in an era: 0.0 (sensible), 0.4 (random). Cards per year: 3.5.
- Deed traits earned per era (sensible): Veteran 5.7, Scarred 2.9, Avenger 1.3, Giantslayer 1.0, Untouched 0.7, Savior 0.6, Last standing 0.2.

## How long an era takes

About 26 minutes: 10.9 minutes of watching the eight fights at normal speed (from the length measured on the real screen), and the rest an estimate: 45 seconds a year on setup, 15 on the results, 10 a card and 25 on a class card.

## Candidate sets

Three ways to put the failing target right.

| | Current | Easy start, harder end | Only 5% off | 15% off health only |
|---|---|---|---|---|
| A sensible player beats the year-8 boss 50% to 70% of the time | 97% **NO** | 73% **NO** | 83% **NO** | 87% **NO** |
| A random player beats it under 25% of the time | 54% **NO** | 15% | 29% **NO** | 34% **NO** |
| A sensible player wins a normal year's fight 75% to 90% of the time | 98% **NO** | 96% **NO** | 92% **NO** | 93% **NO** |
| Every character gets at least one action unlock, in at least 90% of runs | 26% **NO** | 26% **NO** | 25% **NO** | 25% **NO** |
| An era takes 25 to 40 minutes | about 26 minutes | about 26 minutes | about 27 minutes | about 26 minutes |
| About 1.5 reactions for each of your fighters per fight (within 20%) | 1.28 | 1.34 | 1.37 | 1.29 |
| About 0.5 reactions for each enemy per fight (within 20%) | 0.44 | 0.46 | 0.48 | 0.44 |
| At least two children come of age | 3.0 on average, never fewer than 3 | 3.0 on average, never fewer than 3 | 3.0 on average, never fewer than 3 | 3.0 on average, never fewer than 3 |
