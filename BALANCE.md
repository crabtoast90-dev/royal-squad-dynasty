# Balance report: the eight-year era

Written by `npm run sim` on 2026-12-23 17:37 UTC from 1000 seeded eras per player. Do not edit by hand. The 20-year prototype's report is in BALANCE-20-YEARS.md.

"Sensible" is a simple scripted player that fields its strongest four, puts them in the row their class wants and picks good unlocks. "Random" picks everything at random within the rules.

## Headline

- **The current numbers pass 7 of 8 targets. A sensible player beats the boss 66% of the time and a random one 16%; a sensible player wins 88% of normal years.**
- Fails: Every character gets at least one action unlock, in at least 90% of runs (15%).
- Same seed and same picks give the same era: yes.

## The targets

| Target | Result | Pass |
|---|---|---|
| A sensible player beats the year-8 boss 50% to 70% of the time | 66% | yes |
| A random player beats it under 25% of the time | 16% | yes |
| A sensible player wins a normal year's fight 75% to 90% of the time | 88% | yes |
| Every character gets at least one action unlock, in at least 90% of runs | 15% | **NO** |
| An era takes 25 to 40 minutes | about 27 minutes | yes |
| About 1.5 reactions for each of your fighters per fight (within 20%) | 1.50 | yes |
| About 0.5 reactions for each enemy per fight (within 20%) | 0.52 | yes |
| At least two children come of age | 3.0 on average, never fewer than 3 | yes |

## Year by year

| | Year 1 | 2 | 3 | 4 | 5 | 6 | 7 | Boss |
|---|---|---|---|---|---|---|---|---|
| Enemies | 3 | 3 | 4 | 4 | 4 | 4 | 4 | 4 |
| Sensible wins | 99% | 99% | 91% | 81% | 78% | 83% | 86% | 66% |
| Random wins | 96% | 97% | 65% | 51% | 40% | 44% | 37% | 16% |
| Reactions for each of your fighters | 1.2 | 1.1 | 1.4 | 1.5 | 1.5 | 1.6 | 1.5 | 2.3 |
| Reactions for each enemy | 0.3 | 0.3 | 0.4 | 0.5 | 0.5 | 0.5 | 0.5 | 1.2 |
| Reactions that killed or saved someone (yours) | 0.6 | 0.5 | 0.9 | 1.0 | 0.9 | 1.0 | 0.9 | 1.3 |
| Your fighters who fell | 0.3 | 0.2 | 0.9 | 1.4 | 1.4 | 1.2 | 1.1 | 1.8 |

Reactions have a 50% chance to trigger. The combat prototype, with the same 50%, averaged about 7 a fight at 3 against 3 and 16 at 6 against 6.

## Growth

- Actions unlocked on growth cards per era: 8.5. Children who come of age and get a class: 3.0.
- When the owner of a new action fights that year, the action fires 76% of the time (sensible player).
- Fighters who die in an era: 0.4 (sensible), 2.2 (random). Cards per year: 3.5.
- Deed traits earned per era (sensible): Scarred 8.4, Veteran 6.0, Avenger 2.3, Savior 1.3, Giantslayer 0.7, Untouched 0.3, Last standing 0.2.

## How long an era takes

About 27 minutes: 12.4 minutes of watching the eight fights at normal speed (from the length measured on the real screen), and the rest an estimate: 45 seconds a year on setup, 15 on the results, 10 a card and 25 on a class card.
