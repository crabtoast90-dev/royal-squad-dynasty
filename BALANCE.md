# Balance report

Written by `npm run sim` on 2026-12-06 14:18 UTC from 1000 seeded 20-year eras per bot (seeds 1-1000). Do not edit by hand.

## Headline

- **The current numbers pass 11 of 13 targets.** They fail: a coming-of-age every 3 to 5 years (one every 2.9 years (6.9 per era)); 15% to 35% of births have a gift that differs from their house's founding gift (59% of 5721 births).
- **3 of 3 candidate tuning sets pass all 13**: A. Strong houses, B. Middle road, C. Fewer surprises. They are listed below for you to pick from; the game keeps the current numbers until you do.
- Picks matter: with the current numbers the sensible bot beats the year-20 boss 60% of the time, the random bot 14%.
- The ordinary yearly battles are too easy in this placeholder battle: the sensible bot wins 100% of years 1-19 and the random bot 100%. Only the boss tests the squad. Lane B (the battle) owns this.
- Same seed, same picks, same era: yes.

## Every target, current numbers and the candidate sets

| Target | Current numbers | A. Strong houses | B. Middle road | C. Fewer surprises |
|---|---|---|---|---|
| Cards per year: 3 to 5 on average, never more than 7 | PASS: 4.5 on average, most in one year 7 | PASS: 4.1 on average, most in one year 7 | PASS: 4.2 on average, most in one year 7 | PASS: 4.1 on average, most in one year 7 |
| A coming-of-age every 3 to 5 years | **FAIL**: one every 2.9 years (6.9 per era) | PASS: one every 3.2 years (6.3 per era) | PASS: one every 3.1 years (6.4 per era) | PASS: one every 3.2 years (6.3 per era) |
| 7 or 8 fighters in at least 90% of years, never under 5 | PASS: 100% of years, fewest ever 7 | PASS: 100% of years, fewest ever 7 | PASS: 100% of years, fewest ever 7 | PASS: 100% of years, fewest ever 7 |
| Step-down age: average 40 or older; under 10% of step-downs before 35 | PASS: average 45.0, 3% before 35 | PASS: average 45.4, 2% before 35 | PASS: average 45.4, 2% before 35 | PASS: average 45.5, 2% before 35 |
| A "growing close" every 3 to 6 years | PASS: one every 3.7 years (5.4 per era) | PASS: one every 4.2 years (4.7 per era) | PASS: one every 3.9 years (5.2 per era) | PASS: one every 4.2 years (4.7 per era) |
| An eligible pair exists in at least 80% of years | PASS: 89% of years | PASS: 92% of years | PASS: 87% of years | PASS: 92% of years |
| 3 to 6 children on the roster at a time | PASS: 100% of years in range (average 5.1, fewest 2, most 6) | PASS: 100% of years in range (average 4.7, fewest 2, most 6) | PASS: 100% of years in range (average 4.8, fewest 2, most 6) | PASS: 100% of years in range (average 4.7, fewest 2, most 6) |
| The early hook: a coming-of-age, a pairing and a step-down all in the first 5 years in at least 90% of runs | PASS: 100% of runs | PASS: 96% of runs | PASS: 100% of runs | PASS: 96% of runs |
| All four domains among the fighters in at least 80% of years | PASS: 92% of years | PASS: 97% of years | PASS: 97% of years | PASS: 96% of years |
| 15% to 35% of births have a gift that differs from their house's founding gift | **FAIL**: 59% of 5721 births | PASS: 28% of 5254 births | PASS: 29% of 5137 births | PASS: 31% of 5086 births |
| 2% to 5% of births are dual-domain | PASS: 3.3% | PASS: 4.9% | PASS: 4.3% | PASS: 3.4% |
| Picks matter: the sensible bot beats the year-20 boss 50% to 70% of the time | PASS: 60% | PASS: 58% | PASS: 58% | PASS: 59% |
| Picks matter: the random bot beats it under 25% of the time | PASS: 14% | PASS: 9% | PASS: 12% | PASS: 10% |
| **Targets passed** | **11 of 13** | **13 of 13** | **13 of 13** | **13 of 13** |

Notes on how each target is measured (sensible bot unless it says random):

- Cards per year: Counts the cards before the lineup (milestones and events). Adding the after-battle cards (Downed, Spoils) gives 5.7 a year. Years with 7: 16.4%; years with 2 or fewer: 10%.
- A coming-of-age every 3 to 5 years: Six of them are fixed by the starting roster (2 teenagers and 4 children all turn 16 inside the era); the rest are children bred in years 1-4.
- Step-down age: 7.0 step-downs per era, 3% of them the hard stop at 60.
- An eligible pair exists in at least 80% of years: Eligible: a free man and woman on the fighter roster, both 18 or older, not closely related, never guided apart.
- 3 to 6 children on the roster at a time: *(my call)* Passes when at least 90% of years are inside the range.
- The early hook: Separately: coming-of-age 100%, "growing close" card 100%, step-down 100%.

## The candidate sets in plain words

Each set changes only numbers already in `src/dynasty/data.js`. Every set turns on **house dominance**, which fills a gap in the pitch: it says a child carries two gift genes and one is expressed, but not which. With no preference (the current numbers) about 60% of births come out with a gift that differs from their house, because nearly every pairing is between two houses. Dominance means "when a child carries its house's founding gift, that gift usually shows". It needs your OK as a rule, not just a number.

- **A. Strong houses** (13 of 13). Houses keep their gift almost always (95%), but starting families hide more off-gifts (20%), so surprises come from old blood resurfacing. Married couples have more further children (20% a year, 5 years apart); growing close needs a bond of 5. Boss health 1000.
  Numbers: `genes.houseDominance:0.95,genes.hiddenOtherChance:0.2,genes.dualChance:0.05,pairing.anotherChildChance:0.2,pairing.anotherChildGap:5,pairing.bondThreshold:5,battle.boss.hp:1000`
- **B. Middle road** (13 of 13). Houses keep their gift 90% of the time; 10% hidden off-gifts in the starting families. Few further children (10% a year, 4 years apart); growing close needs a bond of 4. Boss health 950.
  Numbers: `genes.houseDominance:0.9,genes.hiddenOtherChance:0.1,genes.dualChance:0.05,pairing.anotherChildChance:0.1,pairing.anotherChildGap:4,pairing.bondThreshold:4,battle.boss.hp:950`
- **C. Fewer surprises** (13 of 13). Houses keep their gift 85% of the time; only 5% hidden off-gifts, so surprises come mostly from cross-house children. Few further children (10% a year, 3 years apart); growing close needs a bond of 5. Dual-domain slightly rarer (4%). Boss health 950.
  Numbers: `genes.houseDominance:0.85,genes.hiddenOtherChance:0.05,genes.dualChance:0.04,pairing.anotherChildChance:0.1,pairing.anotherChildGap:3,pairing.bondThreshold:5,battle.boss.hp:950`

## Other numbers worth watching (current numbers)

- Deaths (third time downed) per era: sensible 0.11, random 0.09.
- Fighters downed per battle (sensible): 0.09 in years 1-19, 2.91 in the boss fight.
- Births per era: 5.7. Recruits arrive only when the roster is short.
- Adult milestone cards that waited a year because the year was full: 0.33 per era.
- Squad strength (sensible / random, a rough sum the bots use): year 1 292 / 237, year 20 577 / 266. The gap is lineup choice (the random bot fields weak or ageing fighters) plus class and growth picks.
- Cards before the lineup, by year: 3.3, 7.0, 5.0, 3.2, 2.6, 6.8, 5.4, 3.3, 2.9, 6.8, 4.2, 3.7, 4.0, 5.8, 4.0, 4.4, 3.1, 5.5, 4.4, 4.0.

## Report only: picks that look automatic (sensible bot, current numbers)

For each card, how often the sensible bot takes each kind of option when it is offered. A kind taken more than 70% of the time it is offered (where an even three-way split is 33%) means that pick is close to automatic: a sign the card needs a real trade-off. No-pick cards (Wed or parted, Downed) are left out.

- **First steps**: wild 61%, yard 34%, road 32%, hearth 32%, library 32%, elders 10%.
- **Seasoned** (looks automatic): deed 82%, rank 67%, training 21%, general 1%.
- **Spoils** (looks automatic): banners 95%, whetstones 37%, scouts 2%, bandages 0%.
- **The gift wakes**: elder 58%, sword 37%, hunt 31%, drill 26%, scholar 14%.
- **Coming of age**: mage 42%, warrior 32%, archer 15%, duelist 11%, battlemage 0%, spellblade 0%.
- **Who steps down**: oldest1 47%, oldest2 38%, oldest3 15%.
- **Squire year**: gift 40%, might 31%, finesse 30%.
- **Growing close** (looks automatic): together 80%, apart 20%.
- **Another child**: notnow 66%, father 21%, mother 13%.
- **A child is born**: mother 66%, father 34%.
- **Mastery**: paragon 68%, signature 48%, secondwind 16%, teacher 0%.
- **Recruiting drive**: mage 60%, archer 57%, warrior 40%, duelist 35%, spellblade 11%, battlemage 2%.

Overall, 23% of the sensible bot's picks went to an option kind it takes more than 70% of the time it is offered.

## Report only: bred cycles over 80 years (sensible bot, 200 campaigns)

Children on the starting roster count as cycle 0 (steered, not bred). Cycle 1 is the first child the player breeds; cycle 2 is a child of a cycle-1 parent, and so on. The pitch expects a pushed line to reach cycle 4 (born around year 55, fighting from year 71).

- Deepest cycle born per campaign: cycle 2 in 1%, cycle 3 in 43%, cycle 4 in 57%.
- Cycle 1: first born around year 4, first comes of age around year 20 (pitch: born 1, fights from 17).
- Cycle 2: first born around year 28, first comes of age around year 44 (pitch: born 19, fights from 35).
- Cycle 3: first born around year 54, first comes of age around year 69 (pitch: born 37, fights from 53).
- Cycle 4: first born around year 75 (pitch: born 55, fights from 71).
- Boss wins across the four eras (sensible): era 1 65%, era 2 49%, era 3 26%, era 4 4%. Later eras use a placeholder step-up (`era.eraStep`).

Run time 28 s.
