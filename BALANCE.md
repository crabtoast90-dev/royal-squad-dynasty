# Balance report

Written by `npm run sim` on 2026-12-06 14:43 UTC from 1000 seeded 20-year eras per bot (seeds 1-1000). Do not edit by hand.

## Headline

- **The current numbers pass 12 of 12 targets.**
- **3 of 3 candidate tuning sets pass all 12**: A. More children, B. Fewer children, C. Old blood resurfaces. They are listed below as alternatives (Brian picked B on 2026-12-06; it is now the current numbers).
- Picks matter: with the current numbers the sensible bot beats the year-20 boss 66% of the time, the random bot 17%.
- The ordinary yearly battles are too easy in this placeholder battle: the sensible bot wins 100% of years 1-19 and the random bot 100%. Only the boss tests the squad. Lane B (the battle) owns this.
- Same seed, same picks, same era: yes.

## Every target, current numbers and the candidate sets

| Target | Current numbers | A. More children | B. Fewer children | C. Old blood resurfaces |
|---|---|---|---|---|
| Cards per year: 3 to 5 on average, never more than 7 | PASS: 4.2 on average, most in one year 7 | PASS: 4.4 on average, most in one year 7 | PASS: 4.2 on average, most in one year 7 | PASS: 4.3 on average, most in one year 7 |
| A coming-of-age every 3 to 5 years | PASS: one every 3.1 years (6.4 per era) | PASS: one every 3.0 years (6.7 per era) | PASS: one every 3.1 years (6.4 per era) | PASS: one every 3.0 years (6.6 per era) |
| 7 or 8 fighters in at least 90% of years, never under 5 | PASS: 100% of years, fewest ever 7 | PASS: 100% of years, fewest ever 7 | PASS: 100% of years, fewest ever 7 | PASS: 100% of years, fewest ever 7 |
| Step-down age: average 40 or older; under 10% of step-downs before 35 | PASS: average 45.4, 2% before 35 | PASS: average 45.2, 3% before 35 | PASS: average 45.4, 2% before 35 | PASS: average 45.3, 2% before 35 |
| A "growing close" every 3 to 6 years | PASS: one every 3.9 years (5.1 per era) | PASS: one every 3.6 years (5.5 per era) | PASS: one every 3.9 years (5.1 per era) | PASS: one every 3.9 years (5.2 per era) |
| An eligible pair exists in at least 80% of years | PASS: 85% of years | PASS: 84% of years | PASS: 85% of years | PASS: 86% of years |
| 3 to 6 children on the roster at a time | PASS: 100% of years in range (average 4.7, fewest 1, most 6) | PASS: 100% of years in range (average 5.0, fewest 3, most 6) | PASS: 100% of years in range (average 4.7, fewest 1, most 6) | PASS: 100% of years in range (average 4.9, fewest 2, most 6) |
| The early hook: a coming-of-age, a pairing and a step-down all in the first 5 years in at least 90% of runs | PASS: 100% of runs | PASS: 99% of runs | PASS: 100% of runs | PASS: 100% of runs |
| All four domains among the fighters in at least 80% of years | PASS: 94% of years | PASS: 94% of years | PASS: 94% of years | PASS: 94% of years |
| 15% to 35% of births have a gift that differs from their house's founding gift *(report only, Brian 2026-12-06)* | report only (outside 15-35%): 40% of 5020 births | report only (outside 15-35%): 40% of 5648 births | report only (outside 15-35%): 40% of 5020 births | report only (outside 15-35%): 41% of 5341 births |
| 2% to 5% of births are dual-domain | PASS: 3.6% | PASS: 4.3% | PASS: 3.6% | PASS: 3.5% |
| Picks matter: the sensible bot beats the year-20 boss 50% to 70% of the time | PASS: 66% | PASS: 53% | PASS: 66% | PASS: 52% |
| Picks matter: the random bot beats it under 25% of the time | PASS: 17% | PASS: 10% | PASS: 17% | PASS: 9% |
| **Targets passed** | **12 of 12** | **12 of 12** | **12 of 12** | **12 of 12** |

Notes on how each target is measured (sensible bot unless it says random):

- Cards per year: Counts the cards before the lineup (milestones and events). Adding the after-battle cards (Downed, Spoils) gives 5.4 a year. Years with 7: 15.5%; years with 2 or fewer: 14%.
- A coming-of-age every 3 to 5 years: Six of them are fixed by the starting roster (2 teenagers and 4 children all turn 16 inside the era); the rest are children bred in years 1-4.
- Step-down age: 6.5 step-downs per era, 3% of them the hard stop at 60.
- An eligible pair exists in at least 80% of years: Eligible: a free man and woman on the fighter roster, both 18 or older, not closely related, never guided apart.
- 3 to 6 children on the roster at a time: *(my call)* Passes when at least 90% of years are inside the range.
- The early hook: Separately: coming-of-age 100%, "growing close" card 100%, step-down 100%.

## The candidate sets in plain words

Each set changes only numbers already in `src/dynasty/data.js`. All keep your calls: house dominance 75%, children bonding as they grow up, off-house births report only.

- **A. More children** (12 of 12). Married couples have further children more often (30% a year, at least 5 years apart). Children who grow up together build bond 0.4 a year. Growing close at bond 4. Enemies grow 3.5% a year; boss health 800.
  Numbers: `pairing.childBondPerYear:0.4,genes.hiddenOtherChance:0.15,genes.dualChance:0.05,pairing.anotherChildChance:0.3,pairing.anotherChildGap:5,pairing.bondThreshold:4,battle.boss.hp:800,battle.enemies.growth:0.035`
- **B. Fewer children** (12 of 12). Further children are rare (10% a year, 5 years apart), so most births come from new pairings. Childhood bond 0.3 a year. Fewer dual-domain children (4%). Boss health 900.
  Numbers: `pairing.childBondPerYear:0.3,genes.hiddenOtherChance:0.15,genes.dualChance:0.04,pairing.anotherChildChance:0.1,pairing.anotherChildGap:5,pairing.bondThreshold:4,battle.boss.hp:900`
- **C. Old blood resurfaces** (12 of 12). One in five starting people hides a different gift, so off-house children turn up even in same-house pairings. Further children 15% a year, 3 years apart. Childhood bond 0.3 a year. Enemies grow 3.5% a year; boss health 800.
  Numbers: `pairing.childBondPerYear:0.3,genes.hiddenOtherChance:0.2,genes.dualChance:0.04,pairing.anotherChildChance:0.15,pairing.anotherChildGap:3,pairing.bondThreshold:4,battle.boss.hp:800,battle.enemies.growth:0.035`

## Other numbers worth watching (current numbers)

- Deaths (third time downed) per era: sensible 0.11, random 0.05.
- Fighters downed per battle (sensible): 0.08 in years 1-19, 2.58 in the boss fight.
- Births per era: 5.0. Recruits arrive only when the roster is short.
- "Growing close" cards where the younger partner is 20 or under (children who grew up together and paired soon after 18): 36%.
- Adult milestone cards that waited a year because the year was full: 0.49 per era.
- Squad strength (sensible / random, a rough sum the bots use): year 1 293 / 236, year 20 583 / 278. The gap is lineup choice (the random bot fields weak or ageing fighters) plus class and growth picks.
- Cards before the lineup, by year: 3.0, 7.0, 4.5, 2.9, 2.4, 6.9, 5.2, 3.1, 2.8, 6.8, 3.6, 3.4, 3.9, 5.8, 3.3, 4.1, 2.9, 5.3, 3.3, 3.4.

## Report only: picks that look automatic (sensible bot, current numbers)

For each card, how often the sensible bot takes each kind of option when it is offered. A kind taken more than 70% of the time it is offered (where an even three-way split is 33%) means that pick is close to automatic: a sign the card needs a real trade-off. No-pick cards (Wed or parted, Downed) are left out.

- **First steps**: wild 59%, hearth 34%, road 33%, yard 33%, library 32%, elders 10%.
- **Seasoned** (looks automatic): deed 80%, rank 60%, training 18%, general 11%.
- **Spoils** (looks automatic): banners 95%, whetstones 37%, scouts 2%, bandages 0%.
- **The gift wakes**: elder 58%, sword 37%, hunt 31%, drill 28%, scholar 13%.
- **Coming of age**: mage 41%, warrior 32%, archer 16%, duelist 11%, battlemage 0%, spellblade 0%.
- **Who steps down**: oldest1 45%, oldest2 39%, oldest3 16%.
- **Squire year**: gift 40%, might 31%, finesse 31%.
- **Growing close** (looks automatic): together 86%, apart 14%.
- **A child is born**: mother 69%, father 31%.
- **Another child**: notnow 38%, mother 33%, father 29%.
- **Mastery** (looks automatic): paragon 70%, signature 44%, secondwind 19%, teacher 0%.
- **Recruiting drive**: mage 64%, archer 57%, warrior 45%, duelist 32%, spellblade 10%, battlemage 7%.

Overall, 27% of the sensible bot's picks went to an option kind it takes more than 70% of the time it is offered.

## Report only: bred cycles over 80 years (sensible bot, 200 campaigns)

Children on the starting roster count as cycle 0 (steered, not bred). Cycle 1 is the first child the player breeds; cycle 2 is a child of a cycle-1 parent, and so on. The pitch expects a pushed line to reach cycle 4 (born around year 55, fighting from year 71).

- Deepest cycle born per campaign: cycle 2 in 4%, cycle 3 in 39%, cycle 4 in 58%.
- Cycle 1: first born around year 5, first comes of age around year 21 (pitch: born 1, fights from 17).
- Cycle 2: first born around year 29, first comes of age around year 45 (pitch: born 19, fights from 35).
- Cycle 3: first born around year 55, first comes of age around year 69 (pitch: born 37, fights from 53).
- Cycle 4: first born around year 75 (pitch: born 55, fights from 71).
- Boss wins across the four eras (sensible): era 1 67%, era 2 55%, era 3 35%, era 4 9%. Later eras use a placeholder step-up (`era.eraStep`).

Run time 31 s.
