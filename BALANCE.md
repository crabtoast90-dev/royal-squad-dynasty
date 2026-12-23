# Balance report: the eight-year era

Written by `npm run sim` on 2026-12-23 23:52 UTC from 1000 seeded eras per player. Do not edit by hand. The 20-year prototype's report is in BALANCE-20-YEARS.md.

"Sensible" is a simple scripted player that fields its strongest, puts them in the row their class wants and picks good unlocks. "Random" picks everything at random within the rules.

## Headline

- **The current numbers pass 10 of 12 targets. A sensible player beats the boss 58% of the time and a random one 3%; a sensible player wins 80% of normal years.**
- Fails: Different squads: the simple answer ("the strongest who can fight, one in front") is best in at most one setup of three (35%).
- Fails: A build around it is worth more than its parts (+21.2 points together, +21.5 for the parts added up (more in 4 of 8 builds)).
- Same seed and same picks give the same era: yes.

## The targets

| Target | Result | Pass |
|---|---|---|
| Different squads: the simple answer ("the strongest who can fight, one in front") is best in at most one setup of three | 35% | **NO** |
| An epic signature on a fielded adult is a clear step in win rate | +7.6 points on average (+4.0 to +11.6) | yes |
| A build around it is worth more than its parts | +21.2 points together, +21.5 for the parts added up (more in 4 of 8 builds) | **NO** |
| Fielding the right answer (half the squad) is worth about 20 points | 18 points on average | yes |
| A family with no answer still wins at least 30% of those years | 37% | yes |
| A sensible player wins 65% or more of the years after a loss | 71% | yes |
| A sensible player wins a normal year's fight 75% to 90% of the time | 80% | yes |
| A sensible player beats the year-8 boss 50% to 70% of the time | 58% | yes |
| A random player beats it under 25% of the time | 3% | yes |
| About two shop pieces a visit for a player who has won most years | 1.6 | yes |
| An era takes 30 to 40 minutes | about 36 minutes | yes |
| About 2% of births have two signatures | 2.0% of 983 | yes |

## Year by year

| | Year 1 | 2 | 3 | 4 | 5 | 6 | 7 | Boss |
|---|---|---|---|---|---|---|---|---|
| Fighters a side (any of) | 2, 3 | 3, 4 | 2, 3, 4, 5 | 3, 4, 5, 6 | 2, 4, 5, 6 | 3, 4, 5, 6 | 2, 3, 4, 5, 6 | 4, 5, 6 |
| Sensible wins | 88% | 84% | 81% | 79% | 75% | 75% | 76% | 58% |
| Random wins | 56% | 39% | 31% | 25% | 19% | 16% | 15% | 3% |
| Reactions for each of your fighters | 0.7 | 0.9 | 1.0 | 1.1 | 1.2 | 1.2 | 1.2 | 1.6 |
| Reactions for each enemy | 0.8 | 0.7 | 1.8 | 1.8 | 2.1 | 2.1 | 2.3 | 1.3 |
| Reactions that killed or saved someone (yours) | 0.3 | 0.8 | 0.7 | 1.1 | 1.2 | 1.2 | 1.0 | 1.8 |
| Your fighters who fell | 0.5 | 1.2 | 1.2 | 1.7 | 1.7 | 1.7 | 1.5 | 2.8 |

Reactions have a 50% chance to trigger. The combat prototype, with the same 50%, averaged about 7 a fight at 3 against 3 and 16 at 6 against 6.

## By the size of the fight

| Fighters a side | Fights (sensible) | Sensible wins, years 3 to 7 | Random wins, years 3 to 7 | Sensible beats the boss |
|---|---|---|---|---|
| 2 | 21% | 78% | 26% | - |
| 3 | 15% | 84% | 28% | - |
| 4 | 18% | 77% | 23% | 48% |
| 5 | 14% | 76% | 17% | 59% |
| 6 | 26% | 73% | 13% | 64% |

## Identity: does the year ask for a different squad?

Measured by `npm run depth` (392 squad screens, every squad the family could send, up to 120 fights each). The simple answer wins 74%, the best squad 84%; where another squad is better, it is better by 16 points.

| Enemy | The simple answer is best | An answer in half the squad is worth | Best squad with no answer at all wins |
|---|---|---|---|
| Shield wall | 44% | +17.7 points | 3% (3 screens had one) |
| Glass cannons | 38% | +9.2 points | 39% (12 screens had one) |
| Swarm | 30% | +18.6 points | 11% (9 screens had one) |
| Champion | 31% | +9.4 points | 51% (16 screens had one) |
| Casters and healers | 32% | +16.7 points | 46% (30 screens had one) |
| Dodgers and fliers | 32% | +33.1 points | 35% (31 screens had one) |
| Duelists | 51% | +19.2 points | 22% (11 screens had one) |

## Signatures and builds

Win rate on the same fights without and with it, on one fielded adult. A build adds the matching actions and two pieces of equipment.

| Epic signature | Without | With | Build: signature alone | Actions and equipment alone | Both |
|---|---|---|---|---|---|
| Titan's Blood | 38% | +8.2 | +7.8 | +11.6 | +21.2 |
| Heart of Winter | 40% | +11.6 | +11.6 | +15.8 | +26.3 |
| Echo | 38% | +4.0 | +5.3 | +13.9 | +17.3 |
| Ageless | 39% | +7.3 | - | - | - |
| Eye of the Storm | 39% | +8.1 | +8.1 | +18.4 | +23.9 |
| Executioner | 38% | +5.3 | +6.6 | +6.7 | +13.6 |
| Prodigy | 36% | +6.8 | - | - | - |
| Dawn | 40% | +9.4 | +9.4 | +21.7 | +31.7 |
| Living Flame | 38% | +10.0 | +10.0 | +8.1 | +18.6 |
| Unshakable | 38% | +4.9 | +4.4 | +12.3 | +16.6 |

## Gold and equipment

- A sensible player earns 95 gold in an era and ends it with 8.3 pieces, 1.4 of them heirlooms.
- Births: 69% carry a common signature, 20% a rare one, 13% an epic one; 2.0% carry two.

## Growth

- Actions unlocked on growth cards per era: 8.8. Children who come of age and get a class: 3.0.
- When the owner of a new action fights that year, the action fires 83% of the time (sensible player).
- Fighters who die in an era: 1.7 (sensible), 5.3 (random). Cards per year: 3.3.
- Deed traits earned per era (sensible): Scarred 12.3, Veteran 3.9, Avenger 1.8, Savior 1.3, Giantslayer 0.6, Last standing 0.4, Untouched 0.1.

## How long an era takes

About 36 minutes: 18.0 minutes of watching the eight fights at normal speed (from the length measured on the real screen), and the rest an estimate: 45 seconds a year on setup, 15 on the results, 10 a card and 25 on a class card.

## Candidate sets

Three ways to move the failing target. The two signature lines were measured with the current numbers only.

| | Current | Harder years | Shorter fights | Shorter and harder |
|---|---|---|---|---|
| Different squads: the simple answer ("the strongest who can fight, one in front") is best in at most one setup of three | 35% **NO** | 37% **NO** | 38% **NO** | 36% **NO** |
| An epic signature on a fielded adult is a clear step in win rate | +7.6 points on average (+4.0 to +11.6) | +7.6 points on average (+4.0 to +11.6) | +7.6 points on average (+4.0 to +11.6) | +7.6 points on average (+4.0 to +11.6) |
| A build around it is worth more than its parts | +21.2 points together, +21.5 for the parts added up (more in 4 of 8 builds) **NO** | +21.2 points together, +21.5 for the parts added up (more in 4 of 8 builds) **NO** | +21.2 points together, +21.5 for the parts added up (more in 4 of 8 builds) **NO** | +21.2 points together, +21.5 for the parts added up (more in 4 of 8 builds) **NO** |
| Fielding the right answer (half the squad) is worth about 20 points | 18 points on average | 17 points on average | 19 points on average | 18 points on average |
| A family with no answer still wins at least 30% of those years | 37% | 32% | 36% | 29% **NO** |
| A sensible player wins 65% or more of the years after a loss | 71% | 66% | 70% | 66% |
| A sensible player wins a normal year's fight 75% to 90% of the time | 80% | 74% **NO** | 79% | 74% **NO** |
| A sensible player beats the year-8 boss 50% to 70% of the time | 58% | 57% | 64% | 61% |
| A random player beats it under 25% of the time | 3% | 2% | 5% | 4% |
| About two shop pieces a visit for a player who has won most years | 1.6 | 1.6 | 1.6 | 1.6 |
| An era takes 30 to 40 minutes | about 36 minutes | about 36 minutes | about 33 minutes | about 33 minutes |
| About 2% of births have two signatures | 2.0% of 983 | 1.8% of 931 | 1.7% of 978 | 2.5% of 959 |
