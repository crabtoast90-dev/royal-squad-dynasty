# Balance report

Written by `npm run sim` on 2026-12-06 21:59 UTC from 1000 seeded 20-year eras per bot (seeds 1-1000). Do not edit by hand.

## Headline

- **The current numbers pass 15 of 15 targets.**
- **2 of 3 candidate tuning sets pass all 15**: B. Fewer children, C. Old blood resurfaces. They are listed below as alternatives (Brian picked B on 2026-12-06; it is now the current numbers). Their old battle numbers were dropped with the B1 battle rework.
- Picks matter: with the current numbers the sensible bot beats the year-20 boss 59% of the time, the random bot 2%.
- Yearly battles can be lost: the sensible bot wins 88% of years 1-19, the random bot 66% (target, Brian 2026-12-06: sensible 80-90%, random under 75%). See "The battle" below.
- Same seed, same picks, same era: yes.
- A year takes about 83 s to play by reading-time estimate (target 60-90 s; most years 59-112 s, longest 137 s); a whole era about 28 minutes. See "How long a year takes".

## Every target, current numbers and the candidate sets

| Target | Current numbers | A. More children | B. Fewer children | C. Old blood resurfaces |
|---|---|---|---|---|
| Cards per year: 3 to 5 on average, never more than 7 | PASS: 4.2 on average, most in one year 7 | PASS: 4.3 on average, most in one year 7 | PASS: 4.2 on average, most in one year 7 | PASS: 4.3 on average, most in one year 7 |
| A coming-of-age every 3 to 5 years | PASS: one every 3.1 years (6.5 per era) | **FAIL**: one every 3.0 years (6.8 per era) | PASS: one every 3.1 years (6.5 per era) | PASS: one every 3.0 years (6.6 per era) |
| 7 or 8 fighters in at least 90% of years; under 5 in fewer than 1% of eras | PASS: 99% of years, under 5 in 0.8% of eras, fewest ever 4 | **FAIL**: 99% of years, under 5 in 1.1% of eras, fewest ever 4 | PASS: 99% of years, under 5 in 0.8% of eras, fewest ever 4 | PASS: 99% of years, under 5 in 0.6% of eras, fewest ever 3 |
| Step-down age: average 40 or older; under 10% of step-downs before 35 | PASS: average 44.6, 7% before 35 | PASS: average 44.5, 8% before 35 | PASS: average 44.6, 7% before 35 | PASS: average 44.6, 7% before 35 |
| A "growing close" every 3 to 6 years | PASS: one every 3.4 years (5.9 per era) | PASS: one every 3.2 years (6.3 per era) | PASS: one every 3.4 years (5.9 per era) | PASS: one every 3.4 years (5.9 per era) |
| An eligible pair exists in at least 80% of years | PASS: 91% of years | PASS: 89% of years | PASS: 91% of years | PASS: 91% of years |
| 3 to 6 children on the roster at a time | PASS: 99% of years in range (average 4.6, fewest 1, most 6) | PASS: 100% of years in range (average 4.9, fewest 1, most 6) | PASS: 99% of years in range (average 4.6, fewest 1, most 6) | PASS: 100% of years in range (average 4.8, fewest 1, most 6) |
| The early hook: a coming-of-age, a pairing and a step-down all in the first 5 years in at least 90% of runs | PASS: 99% of runs | PASS: 100% of runs | PASS: 99% of runs | PASS: 100% of runs |
| All four domains among the fighters in at least 80% of years | PASS: 94% of years | PASS: 94% of years | PASS: 94% of years | PASS: 94% of years |
| 15% to 35% of births have a gift that differs from their house's founding gift *(report only, Brian 2026-12-06)* | report only (outside the range): 41% of 4848 births | report only (outside the range): 41% of 5480 births | report only (outside the range): 41% of 4848 births | report only (outside the range): 41% of 5237 births |
| 2% to 5% of births are dual-domain | PASS: 3.5% | **FAIL**: 5.1% | PASS: 3.5% | PASS: 3.2% |
| Picks matter: the sensible bot beats the year-20 boss 50% to 70% of the time | PASS: 59% | PASS: 56% | PASS: 59% | PASS: 61% |
| Picks matter: the random bot beats it under 25% of the time | PASS: 2% | PASS: 2% | PASS: 2% | PASS: 2% |
| Every deed trait (and Scarred) is earned by someone in at least 10% of eras | PASS: rarest: Last standing 13%, Giantslayer 59% | PASS: rarest: Last standing 13%, Giantslayer 56% | PASS: rarest: Last standing 13%, Giantslayer 59% | PASS: rarest: Last standing 13%, Giantslayer 61% |
| Every class does 5% to 25% of its squad's damage on average (Berserker may go higher) | PASS: Crusader 9% to Berserker 27% (24 of 24 classes with 100+ fights) | PASS: Crusader 9% to Berserker 27% (24 of 24 classes with 100+ fights) | PASS: Crusader 9% to Berserker 27% (24 of 24 classes with 100+ fights) | PASS: Crusader 8% to Berserker 26% (24 of 24 classes with 100+ fights) |
| Yearly battles (years 1-19): the sensible bot wins 80% to 90%, the random bot under 75% | PASS: sensible 88%, random 66% | PASS: sensible 88%, random 66% | PASS: sensible 88%, random 66% | PASS: sensible 88%, random 65% |
| **Targets passed** | **15 of 15** | **12 of 15** | **15 of 15** | **15 of 15** |

Notes on how each target is measured (sensible bot unless it says random):

- Cards per year: Counts the cards before the lineup (milestones and events). Adding the after-battle cards (Downed, Spoils) gives 5.9 a year. Years with 7: 12.9%; years with 2 or fewer: 13%.
- A coming-of-age every 3 to 5 years: Six of them are fixed by the starting roster (2 teenagers and 4 children all turn 16 inside the era); the rest are children bred in years 1-4.
- Step-down age: 6.0 step-downs per era, 7% of them the hard stop at 60.
- An eligible pair exists in at least 80% of years: Eligible: a free man and woman on the fighter roster, both 18 or older, not closely related, never guided apart.
- 3 to 6 children on the roster at a time: *(my call)* Passes when at least 90% of years are inside the range.
- The early hook: Separately: coming-of-age 100%, "growing close" card 99%, step-down 100%.
- Every deed trait (and Scarred) is earned by someone in at least 10% of eras: *(B1)* Share of eras in which at least one fighter earned it: Last standing 13%, Giantslayer 59%, Savior 76%, Untouched 90%, Avenger 98%, Veteran 99%, Scarred 100%.
- Every class does 5% to 25% of its squad's damage on average (Berserker may go higher): *(B1, my call)* Both bots, fighters whose class was picked during the era (starting fighters' classes and cards are filled in by the setup, so they are left out; see the battle section). An even split is 20%.

## The candidate sets in plain words

Each set changes only numbers already in `src/dynasty/data.js`. All keep your calls: house dominance 75%, children bonding as they grow up, off-house births report only.

- **A. More children** (12 of 15). Married couples have further children more often (30% a year, at least 5 years apart). Children who grow up together build bond 0.4 a year. Growing close at bond 4.
  Numbers: `pairing.childBondPerYear:0.4,genes.hiddenOtherChance:0.15,genes.dualChance:0.05,pairing.anotherChildChance:0.3,pairing.anotherChildGap:5,pairing.bondThreshold:4`
- **B. Fewer children** (15 of 15). Further children are rare (10% a year, 5 years apart), so most births come from new pairings. Childhood bond 0.3 a year. Fewer dual-domain children (4%).
  Numbers: `pairing.childBondPerYear:0.3,genes.hiddenOtherChance:0.15,genes.dualChance:0.04,pairing.anotherChildChance:0.1,pairing.anotherChildGap:5,pairing.bondThreshold:4`
- **C. Old blood resurfaces** (15 of 15). One in five starting people hides a different gift, so off-house children turn up even in same-house pairings. Further children 15% a year, 3 years apart. Childhood bond 0.3 a year.
  Numbers: `pairing.childBondPerYear:0.3,genes.hiddenOtherChance:0.2,genes.dualChance:0.04,pairing.anotherChildChance:0.15,pairing.anotherChildGap:3,pairing.bondThreshold:4`

## Other numbers worth watching (current numbers)

- Births per era: 4.8. Recruits arrive only when the roster is short.
- "Growing close" cards where the younger partner is 20 or under (children who grew up together and paired soon after 18): 14%.
- Adult milestone cards that waited a year because the year was full: 0.26 per era.
- Squad strength (sensible / random, a rough sum the bots use): year 1 320 / 265, year 20 426 / 242. The gap is lineup choice (the random bot fields weak or ageing fighters) plus class and growth picks.
- Cards before the lineup, by year: 3.0, 7.0, 4.8, 3.0, 2.8, 6.5, 4.8, 3.3, 2.8, 6.5, 3.4, 3.4, 3.7, 5.5, 3.5, 4.1, 3.2, 4.9, 3.3, 3.8.

## The battle (placeholder auto-battle, current numbers)

Abstract rounds, no grid (see DECISIONS.md, "The auto-battle"). Each year: 6 foes whose health and attack grow 1% a year and roll up to ±35% each year; a battle not won in 9 rounds is lost. Year 20: the boss and 4 escorts. A lost battle gives no Spoils card; Downed cards still come.

Win rate by year (year 20 is the boss):

| Bot | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Sensible | 97% | 93% | 88% | 82% | 82% | 88% | 90% | 88% | 87% | 89% | 89% | 88% | 88% | 88% | 89% | 89% | 87% | 86% | 87% | 59% |
| Random | 90% | 86% | 77% | 71% | 70% | 73% | 74% | 71% | 69% | 69% | 64% | 63% | 60% | 57% | 61% | 55% | 50% | 49% | 49% | 2% |

- Fighters downed per battle: sensible 0.86 in years 1-19 and 1.56 in the boss fight; random 1.55 and 2.94.
- Deaths (third time downed) per era: sensible 2.54, random 6.95.
- Deed traits: % of eras in which someone earned it (sensible / random): Last standing 13% / 8%, Giantslayer 59% / 2%, Savior 76% / 90%, Untouched 90% / 35%, Avenger 98% / 81%, Veteran 99% / 83%, Scarred 100% / 100%.

Damage share by class: the average share of its squad's damage a fighter of that class deals in a battle (an even split of five is 20%), both bots pooled. "Picked in play" counts fighters whose class was chosen during the era (the target); "all" adds the starting fighters, whose classes and earlier cards are filled in by the setup. Active: how often the class active fires per battle (it is ready every third round). Dual-domain fighters are left out of the table.

| Class | Share, picked in play | Share, all | Battles (in play) | Active per battle | Kills per battle |
|---|---|---|---|---|---|
| Berserker | 26.6% | 32.5% | 8765 | - | 1.17 |
| Galeshot | 24.7% | 26.7% | 2380 | - | 1.17 |
| Pyromancer | 23.6% | 23.6% | 9278 | 1.21 | 0.88 |
| Stormcaller | 23.6% | 23.6% | 1483 | 1.31 | 0.74 |
| Emberhawk | 23.6% | 23.6% | 7687 | 1.20 | 1.10 |
| Flamedancer | 23.6% | 23.6% | 2791 | 1.23 | 0.75 |
| Stormblade | 22.8% | 22.8% | 1716 | - | 0.82 |
| Tempest | 22.4% | 22.9% | 3428 | - | 1.01 |
| Flameblade | 22.0% | 22.2% | 2713 | - | 0.93 |
| Immolator | 21.9% | 21.9% | 3033 | - | 0.79 |
| Cryomancer | 19.4% | 19.4% | 2221 | 1.30 | 0.75 |
| Raider | 18.9% | 18.9% | 2212 | 0.87 | 0.69 |
| Shatterbow | 18.8% | 18.8% | 1454 | 1.35 | 0.86 |
| Frostfang | 18.4% | 20.6% | 2857 | - | 0.92 |
| Frostblade | 18.3% | 18.3% | 1824 | - | 0.88 |
| Thunderlord | 18.2% | 18.2% | 4983 | - | 0.60 |
| Paladin | 16.9% | 16.1% | 5431 | 1.01 | 1.11 |
| Dawnblade | 16.5% | 16.5% | 2392 | - | 0.79 |
| Warden | 16.0% | 16.0% | 4550 | - | 0.88 |
| Templar | 14.2% | 14.2% | 7331 | - | 0.79 |
| Dawnbow | 14.1% | 14.1% | 2303 | - | 0.66 |
| Avalanche | 12.5% | 12.9% | 1653 | - | 0.60 |
| Cleric | 11.3% | 12.3% | 2545 | 1.56 | 0.54 |
| Crusader | 8.6% | 8.6% | 4043 | - | 0.47 |

Over 25% when starting fighters count: Berserker 33%, Galeshot 27%. That comes from the setup's backfilled cards (Garrick, the starting Berserker, begins with about +35 Might from a training card at every Seasoned age), not from the class.

Sample battle report (seed 1, sensible bot, the first battle with a down and an avenging kill), as the sim gives it to the cards:

> Year 7: 6 foes, stronger than usual.  
> Round 3: Edmund was downed by the sixth foe.  
> Round 4: Maud killed the sixth foe, avenging Edmund.  
> Won in 6 rounds.  
> Kills: Maud 2, Isolde 2, Corwin 1, Edmund 1.  
> Downed: Edmund.  

A lost battle from the same era:

> Year 19: 6 foes, stronger than usual.  
> Round 2: Osmund was downed by the fourth foe.  
> Round 4: Elinor was downed by the sixth foe.  
> Round 5: Isolde kept Maren from falling.  
> Round 5: Isolde was downed by the fifth foe.  
> Round 7: Maren was downed by the sixth foe.  
> Round 8: Corwin was downed by the fifth foe.  
> Lost: every fighter was downed in round 8.  
> Kills: Maren 2, Corwin 1, Elinor 1.  
> Downed: Osmund, Maren, Corwin, Elinor and Isolde.  

## How long a year takes (reading-time estimate)

*(my call)* Seconds per screen from `ui.time` in data.js: a card 10 s (the pitch: "about ten seconds"), a Continue-only card 4 s, the class card 20 s, plus 3 s for the reveal beat on The gift wakes and Coming of age, the lineup 15 s, the battle report 10 s. Summed over the cards each year actually showed in 200 sensible-bot eras.

- Average year: 83 s (target 60-90 s, Brian 2026-12-06). 10% of years take 59 s or less, 10% take 112 s or more; the longest 137 s.
- A whole 20-year era: about 28 minutes (the pitch: a playtest takes 20 to 30 minutes).

## Report only: picks that look automatic (sensible bot, current numbers)

For each card, how often the sensible bot takes each kind of option when it is offered. A kind taken more than 70% of the time it is offered (where an even three-way split is 33%) means that pick is close to automatic: a sign the card needs a real trade-off. No-pick cards (Wed or parted, Downed) are left out.

- **First steps**: wild 59%, yard 33%, road 33%, library 32%, hearth 32%, elders 11%.
- **Seasoned**: rank 54%, deed 46%, training 23%, general 21%.
- **Spoils** (looks automatic): banners 95%, whetstones 37%, scouts 2%, bandages 0%.
- **The gift wakes**: elder 59%, sword 37%, hunt 32%, drill 27%, scholar 13%.
- **Coming of age**: warrior 32%, duelist 26%, battlemage 14%, mage 14%, archer 10%, spellblade 4%.
- **Who steps down**: oldest2 44%, oldest1 38%, oldest3 18%.
- **Squire year**: gift 37%, finesse 35%, might 31%, vigor 28%.
- **Growing close** (looks automatic): together 79%, apart 21%.
- **A child is born** (looks automatic): mother 71%, father 29%.
- **Mastery** (looks automatic): paragon 77%, signature 36%, secondwind 20%, teacher 0%.
- **Another child**: notnow 41%, mother 34%, father 25%.
- **Recruiting drive**: duelist 45%, mage 41%, warrior 39%, archer 34%, battlemage 33%, spellblade 11%.

Overall, 24% of the sensible bot's picks went to an option kind it takes more than 70% of the time it is offered.

## Report only: bred cycles over 80 years (sensible bot, 200 campaigns)

Children on the starting roster count as cycle 0 (steered, not bred). Cycle 1 is the first child the player breeds; cycle 2 is a child of a cycle-1 parent, and so on. The pitch expects a pushed line to reach cycle 4 (born around year 55, fighting from year 71).

- Deepest cycle born per campaign: cycle 1 in 2%, cycle 2 in 33%, cycle 3 in 57%, cycle 4 in 9%.
- Cycle 1: first born around year 5, first comes of age around year 21 (pitch: born 1, fights from 17).
- Cycle 2: first born around year 30, first comes of age around year 46 (pitch: born 19, fights from 35).
- Cycle 3: first born around year 55, first comes of age around year 70 (pitch: born 37, fights from 53).
- Cycle 4: first born around year 73 (pitch: born 55, fights from 71).
- Boss wins across the four eras (sensible): era 1 60%, era 2 28%, era 3 5%, era 4 0%. Later eras use a placeholder step-up (`era.eraStep`).

Run time 47 s.
