# Balance report: the eight-year era

Written by `npm run sim` on 2026-12-23 11:10 UTC from 1000 seeded eras per player. Do not edit by hand. The 20-year prototype's report is in BALANCE-20-YEARS.md.

"Sensible" is a simple scripted player that fields its strongest four, puts them in the row their class wants and picks good unlocks. "Random" picks everything at random within the rules.

## Headline

- **The current numbers pass 8 of 8 targets. A sensible player beats the boss 56% of the time and a random one 21%; a sensible player wins 87% of normal years.**
- Same seed and same picks give the same era: yes.

## The targets

| Target | Result | Pass |
|---|---|---|
| A sensible player beats the year-8 boss 50% to 70% of the time | 56% | yes |
| A random player beats it under 25% of the time | 21% | yes |
| A sensible player wins a normal year's fight 75% to 90% of the time | 87% | yes |
| Every character gets at least one action unlock, in at least 90% of runs | 95% | yes |
| An era takes 25 to 40 minutes | about 27 minutes | yes |
| About 1.5 reactions for each of your fighters per fight (within 20%) | 1.34 | yes |
| About 0.5 reactions for each enemy per fight (within 20%) | 0.50 | yes |
| At least two children come of age | 3.0 on average, never fewer than 3 | yes |

## Year by year

| | Year 1 | 2 | 3 | 4 | 5 | 6 | 7 | Boss |
|---|---|---|---|---|---|---|---|---|
| Enemies | 3 | 3 | 4 | 4 | 4 | 4 | 4 | 4 |
| Sensible wins | 99% | 99% | 96% | 86% | 76% | 74% | 79% | 56% |
| Random wins | 96% | 97% | 87% | 69% | 59% | 56% | 54% | 21% |
| Reactions for each of your fighters | 1.2 | 1.1 | 1.1 | 1.3 | 1.3 | 1.5 | 1.3 | 2.0 |
| Reactions for each enemy | 0.3 | 0.3 | 0.4 | 0.4 | 0.5 | 0.5 | 0.5 | 1.2 |
| Reactions that killed or saved someone (yours) | 0.6 | 0.5 | 0.9 | 1.2 | 1.2 | 1.0 | 0.9 | 1.2 |
| Your fighters who fell | 0.3 | 0.3 | 0.6 | 1.1 | 1.5 | 1.5 | 1.4 | 2.2 |

Reactions have a 50% chance to trigger. The combat prototype, with the same 50%, averaged about 7 a fight at 3 against 3 and 16 at 6 against 6.

## Growth

- Actions unlocked on growth cards per era: 11.0. Children who come of age and get a class: 3.0.
- When the owner of a new action fights that year, the action fires 70% of the time (sensible player).
- Fighters who die in an era: 0.3 (sensible), 1.2 (random). Cards per year: 3.5.
- Deed traits earned per era (sensible): Scarred 9.0, Veteran 5.9, Avenger 1.4, Savior 0.7, Giantslayer 0.6, Untouched 0.3, Last standing 0.2.

## How long an era takes

About 27 minutes: 11.9 minutes of watching the eight fights at normal speed (from the length measured on the real screen), and the rest an estimate: 45 seconds a year on setup, 15 on the results, 10 a card and 25 on a class card.
