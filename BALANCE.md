# Balance report

Written by `npm run sim` on 2026-12-07 06:34 UTC from 1000 seeded 20-year eras per bot (seeds 1-1000). Do not edit by hand.

## Headline

- **The current numbers pass 15 of 15 targets.**
- **2 of 3 candidate tuning sets pass all 15**: B. Fewer children, C. Old blood resurfaces. They are listed below as alternatives (Brian picked B on 2026-12-06; it is now the current numbers). Their old battle numbers were dropped with the B1 battle rework.
- Picks matter: with the current numbers the sensible bot beats the year-20 boss 57% of the time, the random bot 2%.
- Yearly battles can be lost: the sensible bot wins 87% of years 1-19, the random bot 65% (target, Brian 2026-12-06: sensible 80-90%, random under 75%). See "The battle" below.
- Same seed, same picks, same era: yes.
- A year takes about 84 s to play by reading-time estimate (target 60-90 s; most years 60-114 s, longest 141 s); a whole era about 28 minutes. See "How long a year takes".

## Every target, current numbers and the candidate sets

| Target | Current numbers | A. More children | B. Fewer children | C. Old blood resurfaces |
|---|---|---|---|---|
| Cards per year: 3 to 5 on average, never more than 7 | PASS: 4.2 on average, most in one year 7 | PASS: 4.3 on average, most in one year 7 | PASS: 4.2 on average, most in one year 7 | PASS: 4.3 on average, most in one year 7 |
| A coming-of-age every 3 to 5 years | PASS: one every 3.1 years (6.5 per era) | **FAIL**: one every 3.0 years (6.8 per era) | PASS: one every 3.1 years (6.5 per era) | PASS: one every 3.0 years (6.7 per era) |
| 7 or 8 fighters in at least 90% of years; under 5 in fewer than 1% of eras | PASS: 99% of years, under 5 in 0.3% of eras, fewest ever 4 | PASS: 99% of years, under 5 in 0.3% of eras, fewest ever 4 | PASS: 99% of years, under 5 in 0.3% of eras, fewest ever 4 | PASS: 99% of years, under 5 in 0.9% of eras, fewest ever 4 |
| Step-down age: average 40 or older; under 10% of step-downs before 35 | PASS: average 44.7, 7% before 35 | PASS: average 44.6, 7% before 35 | PASS: average 44.7, 7% before 35 | PASS: average 44.7, 7% before 35 |
| A "growing close" every 3 to 6 years | PASS: one every 3.5 years (5.8 per era) | PASS: one every 3.3 years (6.1 per era) | PASS: one every 3.5 years (5.8 per era) | PASS: one every 3.5 years (5.8 per era) |
| An eligible pair exists in at least 80% of years | PASS: 91% of years | PASS: 89% of years | PASS: 91% of years | PASS: 91% of years |
| 3 to 6 children on the roster at a time | PASS: 99% of years in range (average 4.6, fewest 0, most 6) | PASS: 100% of years in range (average 4.9, fewest 1, most 6) | PASS: 99% of years in range (average 4.6, fewest 0, most 6) | PASS: 100% of years in range (average 4.8, fewest 1, most 6) |
| The early hook: a coming-of-age, a pairing and a step-down all in the first 5 years in at least 90% of runs | PASS: 99% of runs | PASS: 99% of runs | PASS: 99% of runs | PASS: 99% of runs |
| All four domains among the fighters in at least 80% of years | PASS: 93% of years | PASS: 93% of years | PASS: 93% of years | PASS: 94% of years |
| 15% to 35% of births have a gift that differs from their house's founding gift *(report only, Brian 2026-12-06)* | report only (outside the range): 40% of 4835 births | report only (outside the range): 39% of 5444 births | report only (outside the range): 40% of 4835 births | report only (outside the range): 41% of 5191 births |
| 2% to 5% of births are dual-domain | PASS: 3.4% | PASS: 4.2% | PASS: 3.4% | PASS: 3.5% |
| Picks matter: the sensible bot beats the year-20 boss 50% to 70% of the time | PASS: 57% | PASS: 57% | PASS: 57% | PASS: 56% |
| Picks matter: the random bot beats it under 25% of the time | PASS: 2% | PASS: 2% | PASS: 2% | PASS: 1% |
| Every deed trait (and Scarred) is earned by someone in at least 10% of eras | PASS: rarest: Last standing 14%, Giantslayer 57% | PASS: rarest: Last standing 13%, Giantslayer 57% | PASS: rarest: Last standing 14%, Giantslayer 57% | PASS: rarest: Last standing 11%, Giantslayer 56% |
| Every class does 5% to 25% of its squad's damage on average (Berserker may go higher) | PASS: Crusader 9% to Berserker 26% (24 of 24 classes with 100+ fights) | PASS: Crusader 9% to Berserker 26% (24 of 24 classes with 100+ fights) | PASS: Crusader 9% to Berserker 26% (24 of 24 classes with 100+ fights) | PASS: Crusader 9% to Berserker 26% (24 of 24 classes with 100+ fights) |
| Yearly battles (years 1-19): the sensible bot wins 80% to 90%, the random bot under 75% | PASS: sensible 87%, random 65% | PASS: sensible 87%, random 66% | PASS: sensible 87%, random 65% | PASS: sensible 88%, random 65% |
| **Targets passed** | **15 of 15** | **14 of 15** | **15 of 15** | **15 of 15** |

Notes on how each target is measured (sensible bot unless it says random):

- Cards per year: Counts the cards before the lineup (milestones and events). Adding the after-battle cards (Downed, Spoils) gives 5.9 a year. Years with 7: 12.8%; years with 2 or fewer: 13%.
- A coming-of-age every 3 to 5 years: Six of them are fixed by the starting roster (2 teenagers and 4 children all turn 16 inside the era); the rest are children bred in years 1-4.
- Step-down age: 6.1 step-downs per era, 6% of them the hard stop at 60.
- An eligible pair exists in at least 80% of years: Eligible: a free man and woman on the fighter roster, both 18 or older, not closely related, never guided apart.
- 3 to 6 children on the roster at a time: *(my call)* Passes when at least 90% of years are inside the range.
- The early hook: Separately: coming-of-age 100%, "growing close" card 99%, step-down 100%.
- Every deed trait (and Scarred) is earned by someone in at least 10% of eras: *(B1)* Share of eras in which at least one fighter earned it: Last standing 14%, Giantslayer 57%, Savior 76%, Untouched 91%, Avenger 98%, Veteran 98%, Scarred 100%.
- Every class does 5% to 25% of its squad's damage on average (Berserker may go higher): *(B1, my call)* Both bots, fighters whose class was picked during the era (starting fighters' classes and cards are filled in by the setup, so they are left out; see the battle section). An even split is 20%.

## The candidate sets in plain words

Each set changes only numbers already in `src/dynasty/data.js`. All keep your calls: house dominance 75%, children bonding as they grow up, off-house births report only.

- **A. More children** (14 of 15). Married couples have further children more often (30% a year, at least 5 years apart). Children who grow up together build bond 0.4 a year. Growing close at bond 4.
  Numbers: `pairing.childBondPerYear:0.4,genes.hiddenOtherChance:0.15,genes.dualChance:0.05,pairing.anotherChildChance:0.3,pairing.anotherChildGap:5,pairing.bondThreshold:4`
- **B. Fewer children** (15 of 15). Further children are rare (10% a year, 5 years apart), so most births come from new pairings. Childhood bond 0.3 a year. Fewer dual-domain children (4%).
  Numbers: `pairing.childBondPerYear:0.3,genes.hiddenOtherChance:0.15,genes.dualChance:0.04,pairing.anotherChildChance:0.1,pairing.anotherChildGap:5,pairing.bondThreshold:4`
- **C. Old blood resurfaces** (15 of 15). One in five starting people hides a different gift, so off-house children turn up even in same-house pairings. Further children 15% a year, 3 years apart. Childhood bond 0.3 a year.
  Numbers: `pairing.childBondPerYear:0.3,genes.hiddenOtherChance:0.2,genes.dualChance:0.04,pairing.anotherChildChance:0.15,pairing.anotherChildGap:3,pairing.bondThreshold:4`

## Other numbers worth watching (current numbers)

- Births per era: 4.8. Recruits arrive only when the roster is short.
- "Growing close" cards where the younger partner is 20 or under (children who grew up together and paired soon after 18): 13%.
- Adult milestone cards that waited a year because the year was full: 0.32 per era.
- Squad strength (sensible / random, a rough sum the bots use): year 1 318 / 265, year 20 419 / 239. The gap is lineup choice (the random bot fields weak or ageing fighters) plus class and growth picks.
- Cards before the lineup, by year: 3.0, 7.0, 4.8, 3.0, 2.8, 6.5, 4.8, 3.2, 2.8, 6.5, 3.5, 3.3, 3.7, 5.5, 3.4, 4.0, 3.2, 4.9, 3.3, 3.9.

## The battle (placeholder auto-battle, current numbers)

Abstract rounds, no grid (see DECISIONS.md, "The auto-battle"). Each year: 6 foes whose health and attack grow 1% a year and roll up to ±35% each year; a battle not won in 9 rounds is lost. Year 20: the boss and 4 escorts. A lost battle gives no Spoils card; Downed cards still come.

Win rate by year (year 20 is the boss):

| Bot | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Sensible | 98% | 94% | 89% | 84% | 81% | 87% | 89% | 87% | 85% | 84% | 86% | 88% | 85% | 85% | 89% | 88% | 87% | 86% | 87% | 57% |
| Random | 90% | 83% | 73% | 67% | 72% | 76% | 74% | 71% | 68% | 67% | 65% | 66% | 57% | 53% | 56% | 53% | 49% | 50% | 49% | 2% |

- Fighters downed per battle: sensible 0.89 in years 1-19 and 1.63 in the boss fight; random 1.59 and 2.89.
- Deaths (third time downed) per era: sensible 2.63, random 7.15.
- Deed traits: % of eras in which someone earned it (sensible / random): Last standing 14% / 8%, Giantslayer 57% / 2%, Savior 76% / 91%, Untouched 91% / 33%, Avenger 98% / 81%, Veteran 98% / 82%, Scarred 100% / 100%.

Damage share by class: the average share of its squad's damage a fighter of that class deals in a battle (an even split of five is 20%), both bots pooled. "Picked in play" counts fighters whose class was chosen during the era (the target); "all" adds the starting fighters, whose classes and earlier cards are filled in by the setup. Active: how often the class active fires per battle (it is ready every third round). Dual-domain fighters are left out of the table.

| Class | Share, picked in play | Share, all | Battles (in play) | Active per battle | Kills per battle |
|---|---|---|---|---|---|
| Berserker | 26.1% | 32.2% | 8581 | - | 1.14 |
| Galeshot | 24.8% | 26.9% | 2308 | - | 1.19 |
| Stormcaller | 24.3% | 24.3% | 1465 | 1.29 | 0.71 |
| Pyromancer | 23.4% | 23.4% | 8804 | 1.23 | 0.88 |
| Emberhawk | 23.4% | 23.4% | 7830 | 1.22 | 1.12 |
| Flamedancer | 23.3% | 23.3% | 2680 | 1.21 | 0.75 |
| Stormblade | 22.6% | 22.6% | 1649 | - | 0.85 |
| Tempest | 22.3% | 23.3% | 3358 | - | 1.01 |
| Immolator | 21.9% | 21.9% | 2950 | - | 0.82 |
| Flameblade | 21.9% | 22.2% | 2919 | - | 0.93 |
| Cryomancer | 20.1% | 20.1% | 2337 | 1.33 | 0.75 |
| Raider | 19.0% | 19.0% | 2522 | 0.89 | 0.68 |
| Frostfang | 18.9% | 20.8% | 2803 | - | 0.94 |
| Shatterbow | 18.6% | 18.6% | 1466 | 1.39 | 0.87 |
| Frostblade | 18.5% | 18.5% | 1880 | - | 0.84 |
| Thunderlord | 18.2% | 18.2% | 4722 | - | 0.61 |
| Paladin | 16.9% | 16.2% | 5621 | 1.01 | 1.09 |
| Dawnblade | 16.4% | 16.4% | 2386 | - | 0.83 |
| Warden | 16.2% | 16.2% | 4667 | - | 0.86 |
| Templar | 14.5% | 14.5% | 7424 | - | 0.80 |
| Dawnbow | 14.3% | 14.3% | 2180 | - | 0.67 |
| Avalanche | 13.1% | 13.1% | 1925 | - | 0.57 |
| Cleric | 11.4% | 12.5% | 2435 | 1.59 | 0.55 |
| Crusader | 8.7% | 8.7% | 4105 | - | 0.45 |

Over 25% when starting fighters count: Berserker 32%, Galeshot 27%. That comes from the setup's backfilled cards (Garrick, the starting Berserker, begins with about +35 Might from a training card at every Seasoned age), not from the class.

Sample battle report (seed 1, sensible bot, the first battle with a down and an avenging kill), as the sim gives it to the cards:

> Year 5: 6 foes.  
> Round 1: Maud was downed by the sixth foe.  
> Round 4: Isolde kept Corwin from falling.  
> Round 5: Isolde kept Corwin from falling.  
> Round 5: Corwin was downed by the sixth foe.  
> Round 6: Isolde kept Elinor from falling.  
> Round 7: Roderick killed the sixth foe, avenging Maud and Corwin.  
> Won in 7 rounds.  
> Kills: Roderick 3, Elinor 1, Corwin 1, Isolde 1.  
> Downed: Maud and Corwin.  

A lost battle from the same era:

> Year 13: 6 foes, stronger than usual.  
> Round 2: Agatha was downed by the sixth foe.  
> Round 4: Isolde kept Maren from falling.  
> Round 4: Isolde was downed by the sixth foe.  
> Round 7: Hal was downed by the sixth foe.  
> Round 8: Maren was downed by the sixth foe.  
> Lost: after 9 rounds 1 foes still held the field.  
> Kills: Hal 2, Corwin 1, Isolde 1, Maren 1.  
> Downed: Hal, Agatha, Isolde and Maren.  

## How long a year takes (reading-time estimate)

*(my call)* Seconds per screen from `ui.time` in data.js: a card 10 s (the pitch: "about ten seconds"), a Continue-only card 4 s, the class card 20 s, plus 5 s for the reveal beat on The gift wakes and Coming of age, the lineup 15 s, the battle report 10 s. Summed over the cards each year actually showed in 200 sensible-bot eras.

- Average year: 84 s (target 60-90 s, Brian 2026-12-06). 10% of years take 60 s or less, 10% take 114 s or more; the longest 141 s.
- A whole 20-year era: about 28 minutes (the pitch: a playtest takes 20 to 30 minutes).

## Report only: picks that look automatic (sensible bot, current numbers)

For each card, how often the sensible bot takes each kind of option when it is offered. A kind taken more than 70% of the time it is offered (where an even three-way split is 33%) means that pick is close to automatic: a sign the card needs a real trade-off. No-pick cards (Wed or parted, Downed) are left out.

- **First steps**: wild 60%, road 33%, yard 33%, hearth 33%, library 31%, elders 10%.
- **Seasoned**: rank 54%, deed 44%, training 23%, general 21%.
- **Spoils** (looks automatic): banners 95%, whetstones 37%, scouts 2%, bandages 0%.
- **The gift wakes**: elder 59%, sword 37%, hunt 31%, drill 26%, scholar 14%.
- **Coming of age**: warrior 34%, duelist 26%, mage 14%, battlemage 13%, archer 10%, spellblade 4%.
- **Who steps down**: oldest2 44%, oldest1 40%, oldest3 17%.
- **Squire year**: gift 36%, finesse 34%, might 33%, vigor 27%.
- **Growing close** (looks automatic): together 81%, apart 19%.
- **Another child**: notnow 38%, mother 37%, father 25%.
- **A child is born** (looks automatic): mother 70%, father 30%.
- **Mastery** (looks automatic): paragon 75%, signature 38%, secondwind 21%, teacher 0%.
- **Recruiting drive**: mage 44%, duelist 44%, warrior 39%, battlemage 35%, archer 34%, spellblade 9%.

Overall, 23% of the sensible bot's picks went to an option kind it takes more than 70% of the time it is offered.

## Report only: bred cycles over 80 years (sensible bot, 200 campaigns)

Children on the starting roster count as cycle 0 (steered, not bred). Cycle 1 is the first child the player breeds; cycle 2 is a child of a cycle-1 parent, and so on. The pitch expects a pushed line to reach cycle 4 (born around year 55, fighting from year 71).

- Deepest cycle born per campaign: cycle 1 in 1%, cycle 2 in 36%, cycle 3 in 54%, cycle 4 in 10%.
- Cycle 1: first born around year 5, first comes of age around year 21 (pitch: born 1, fights from 17).
- Cycle 2: first born around year 31, first comes of age around year 47 (pitch: born 19, fights from 35).
- Cycle 3: first born around year 55, first comes of age around year 69 (pitch: born 37, fights from 53).
- Cycle 4: first born around year 73 (pitch: born 55, fights from 71).
- Boss wins across the four eras (sensible): era 1 51%, era 2 27%, era 3 4%, era 4 0%. Later eras use a placeholder step-up (`era.eraStep`).

Run time 53 s.
