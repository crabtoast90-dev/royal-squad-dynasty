# Balance report

Written by `npm run sim` on 2026-12-07 07:58 UTC from 1000 seeded 10-year eras per bot (seeds 1-1000). Do not edit by hand.

## Headline

- **The current numbers pass 15 of 16 targets.** They fail: every deed trait (and Scarred) is earned by someone in at least 10% of eras (rarest: Last standing 7%, Untouched 33%).
- **0 of 3 candidate tuning sets pass all 16**: none. They are listed below as alternatives (Brian picked B on 2026-12-06; it is now the current numbers). Their old battle numbers were dropped with the B1 battle rework.
- Picks matter: with the current numbers the sensible bot beats the year-10 boss 68% of the time, the random bot 2%.
- Yearly battles can be lost: the sensible bot wins 88% of years 1-9, the random bot 28% (target, Brian 2026-12-06: sensible 80-90%, random under 75%). See "The battle" below.
- Fights (manual party battle, M1) take about 4.1 minutes in an ordinary year and 5.7 for the boss by turn-time estimate (targets 3-5 and 5-8). 77% of the sensible bot's battle turns had an obvious choice (37% because only the basic attack was legal: no points).
- Same seed, same picks, same era: yes.
- A year's cards take about 88 s to play by reading-time estimate (target 60-90 s; most years 59-125 s, longest 137 s); with its fight a year takes about 5.8 minutes (most 3.7-8.4; the pitch's combat section: "a typical year should take 8 to 10 minutes"), a whole era about 58 minutes (the pitch: "about an hour"). See "How long a year takes".

## Every target, current numbers and the candidate sets

| Target | Current numbers | A. More children | B. Fewer children | C. Old blood resurfaces |
|---|---|---|---|---|
| Cards per year: 3 to 5 on average, never more than 7 | PASS: 4.4 on average, most in one year 7 | PASS: 4.4 on average, most in one year 7 | PASS: 4.4 on average, most in one year 7 | PASS: 4.5 on average, most in one year 7 |
| A coming-of-age every 2 to 5 years | PASS: one every 2.5 years (4.0 per era) | PASS: one every 2.5 years (4.0 per era) | PASS: one every 2.5 years (4.0 per era) | PASS: one every 2.5 years (4.0 per era) |
| 7 or 8 fighters in at least 90% of years; under 5 in fewer than 1% of eras | PASS: 100% of years, under 5 in 0.3% of eras, fewest ever 4 | PASS: 100% of years, under 5 in 0.5% of eras, fewest ever 4 | PASS: 100% of years, under 5 in 0.3% of eras, fewest ever 4 | PASS: 100% of years, under 5 in 0.3% of eras, fewest ever 4 |
| Step-down age: average 40 or older; under 10% of step-downs before 35 | PASS: average 46.3, 0% before 35 | PASS: average 46.3, 0% before 35 | PASS: average 46.3, 0% before 35 | PASS: average 46.1, 0% before 35 |
| A "growing close" every 3 to 6 years | PASS: one every 3.9 years (2.6 per era) | PASS: one every 3.9 years (2.5 per era) | PASS: one every 3.9 years (2.6 per era) | PASS: one every 3.9 years (2.6 per era) |
| An eligible pair exists in at least 80% of years | PASS: 97% of years | PASS: 98% of years | PASS: 97% of years | PASS: 98% of years |
| 3 to 6 children on the roster at a time | PASS: 100% of years in range (average 4.8, fewest 3, most 6) | PASS: 100% of years in range (average 5.0, fewest 3, most 6) | PASS: 100% of years in range (average 4.8, fewest 3, most 6) | PASS: 100% of years in range (average 5.0, fewest 3, most 6) |
| The early hook: a coming-of-age, a pairing and a step-down all in the first 5 years in at least 90% of runs | PASS: 97% of runs | PASS: 97% of runs | PASS: 97% of runs | PASS: 97% of runs |
| All four domains among the fighters in at least 80% of years | PASS: 99% of years | PASS: 99% of years | PASS: 99% of years | PASS: 99% of years |
| 15% to 35% of births have a gift that differs from their house's founding gift *(report only, Brian 2026-12-06)* | report only (inside the range): 31% of 2276 births | report only (inside the range): 31% of 2469 births | report only (inside the range): 31% of 2276 births | report only (inside the range): 34% of 2485 births |
| 2% to 5% of births are dual-domain | PASS: 4.0% | **FAIL**: 5.1% | PASS: 4.0% | PASS: 3.3% |
| Picks matter: the sensible bot beats the year-10 boss 50% to 70% of the time | PASS: 68% | PASS: 66% | PASS: 68% | PASS: 67% |
| Picks matter: the random bot beats it under 25% of the time | PASS: 2% | PASS: 3% | PASS: 2% | PASS: 3% |
| Every deed trait (and Scarred) is earned by someone in at least 10% of eras | **FAIL**: rarest: Last standing 7%, Untouched 33% | **FAIL**: rarest: Last standing 7%, Untouched 32% | **FAIL**: rarest: Last standing 7%, Untouched 33% | **FAIL**: rarest: Last standing 7%, Untouched 31% |
| Every class does 5% to 25% of its squad's damage on average (Berserker may go higher) | PASS: Crusader 8% to Galeshot 24% (24 of 24 classes with 100+ fights) | PASS: Crusader 8% to Galeshot 25% (24 of 24 classes with 100+ fights) | PASS: Crusader 8% to Galeshot 24% (24 of 24 classes with 100+ fights) | PASS: Crusader 8% to Stormblade 25% (24 of 24 classes with 100+ fights) |
| Yearly battles (years 1-9): the sensible bot wins 80% to 90%, the random bot under 75% | PASS: sensible 88%, random 28% | PASS: sensible 87%, random 28% | PASS: sensible 88%, random 28% | PASS: sensible 88%, random 29% |
| Fights take 3 to 5 minutes in an ordinary year and 5 to 8 for the boss (average, turn-time estimate) | PASS: ordinary 4.1 min (most 2.3-6.2), boss 5.7 min (most 4.1-7.5) | PASS: ordinary 4.1 min (most 2.3-6.2), boss 5.7 min (most 4.2-7.5) | PASS: ordinary 4.1 min (most 2.3-6.2), boss 5.7 min (most 4.1-7.5) | PASS: ordinary 4.1 min (most 2.4-6.2), boss 5.8 min (most 4.2-7.5) |
| **Targets passed** | **15 of 16** | **14 of 16** | **15 of 16** | **15 of 16** |

Notes on how each target is measured (sensible bot unless it says random):

- Cards per year: Counts the cards before the lineup (milestones and events). Adding the after-battle cards (Downed, Spoils) gives 6.2 a year. Years with 7: 24.1%; years with 2 or fewer: 15%.
- A coming-of-age every 2 to 5 years: Six of them are fixed by the starting roster (2 teenagers and 4 children all turn 16 inside the era); the rest are children bred in years 1-4.
- Step-down age: 3.9 step-downs per era, 3% of them the hard stop at 60.
- An eligible pair exists in at least 80% of years: Eligible: a free man and woman on the fighter roster, both 18 or older, not closely related, never guided apart.
- 3 to 6 children on the roster at a time: *(my call)* Passes when at least 90% of years are inside the range.
- The early hook: Separately: coming-of-age 100%, "growing close" card 97%, step-down 100%.
- Every deed trait (and Scarred) is earned by someone in at least 10% of eras: *(B1)* Share of eras in which at least one fighter earned it: Last standing 7%, Untouched 33%, Veteran 38%, Savior 65%, Giantslayer 71%, Avenger 80%, Scarred 99%.
- Every class does 5% to 25% of its squad's damage on average (Berserker may go higher): *(B1, my call)* Both bots, fighters whose class was picked during the era (starting fighters' classes and cards are filled in by the setup, so they are left out; see the battle section). An even split is 20%.
- Fights take 3 to 5 minutes in an ordinary year and 5 to 8 for the boss (average, turn-time estimate): *(M1, my call)* 8 s per fighter action (pick an action, pick a target, see it land) and 2 s per foe turn, summed over each fight the sensible bot played. Brian measures the real times when he plays (PLAN M2).

## The candidate sets in plain words

Each set changes only numbers already in `src/dynasty/data.js`. All keep your calls: house dominance 75%, children bonding as they grow up, off-house births report only.

- **A. More children** (14 of 16). Married couples have further children more often (30% a year, at least 5 years apart). Children who grow up together build bond 0.4 a year. Growing close at bond 4.
  Numbers: `pairing.childBondPerYear:0.4,genes.hiddenOtherChance:0.15,genes.dualChance:0.05,pairing.anotherChildChance:0.3,pairing.anotherChildGap:5,pairing.bondThreshold:4`
- **B. Fewer children** (15 of 16). Further children are rare (10% a year, 5 years apart), so most births come from new pairings. Childhood bond 0.3 a year. Fewer dual-domain children (4%).
  Numbers: `pairing.childBondPerYear:0.3,genes.hiddenOtherChance:0.15,genes.dualChance:0.04,pairing.anotherChildChance:0.1,pairing.anotherChildGap:5,pairing.bondThreshold:4`
- **C. Old blood resurfaces** (15 of 16). One in five starting people hides a different gift, so off-house children turn up even in same-house pairings. Further children 15% a year, 3 years apart. Childhood bond 0.3 a year.
  Numbers: `pairing.childBondPerYear:0.3,genes.hiddenOtherChance:0.2,genes.dualChance:0.04,pairing.anotherChildChance:0.15,pairing.anotherChildGap:3,pairing.bondThreshold:4`

## Other numbers worth watching (current numbers)

- Births per era: 2.3. Recruits arrive only when the roster is short.
- "Growing close" cards where the younger partner is 20 or under (children who grew up together and paired soon after 18): 17%.
- Adult milestone cards that waited a year because the year was full: 0.39 per era.
- Squad strength (sensible / random, a rough sum the bots use): year 1 274 / 224, year 10 275 / 157. The gap is lineup choice (the random bot fields weak or ageing fighters) plus class and growth picks.
- Cards before the lineup, by year: 3.0, 7.0, 4.7, 2.9, 2.4, 6.6, 4.8, 3.3, 2.6, 6.6.

## The battle (manual party battle, M1; played here by the bots, current numbers)

The pitch's "Manual combat test" (see DECISIONS.md, "The party battle"). Turn order by Finesse; on a fighter's turn an action (basic attack, discipline ability, gift ability, class active) and a target; a shared pool of points (starts 3, caps 5; a basic attack adds 1, an ability spends 1); foes show whom they will attack next. Each ordinary year: 3 to 5 foes whose health and attack grow 0.0% a year and roll up to ±30%. Year 10: the boss and 2 lesser foes; every 3rd boss turn is a heavy attack (x3), announced the turn before. A fight ends when one side is gone (the squad never withdraws). A lost battle gives no Spoils card; Downed cards still come. Here the sensible and random bots play every action; Brian plays them by hand once the battle screen (M2) is built.

Win rate by year (year 10 is the boss):

| Bot | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Sensible | 98% | 92% | 88% | 84% | 85% | 88% | 87% | 83% | 84% | 68% |
| Random | 48% | 24% | 28% | 20% | 27% | 34% | 31% | 22% | 16% | 2% |

Fight length (turn-time estimate: 8 s a fighter action, 2 s a foe turn) *(my call)*:

| | Ordinary year, sensible | Boss, sensible | Ordinary year, random | Boss, random |
|---|---|---|---|---|
| Minutes (average; 10th-90th percentile) | 4.1 (2.3-6.2) | 5.7 (4.1-7.5) | 4.3 | 3.8 |
| Rounds | 6.5 | 10.1 | 7.6 | 8.2 |
| Fighter actions (player decisions) | 26.8 | 37.7 | 25.4 | 23.4 |
| Foe turns | 15.9 | 19.8 | 26.1 | 21.4 |

- Obvious choices *(my call, how it is measured)*: the sensible bot scores every legal action at its best target (expected damage, kills, freezes, useful healing and Shield against the foes' shown intents, and the point it gains or spends). A turn counts as obvious when only one action is legal (no points, so only the basic attack) or the best action scores at least 30% more than the next best. **77% of its 278842 battle turns were obvious** (37% had only the basic attack). This is the bot's view, not a player's; the pitch asks Brian to count the obvious turns when he plays.
- Fighters downed per battle: sensible 0.80 in years 1-9 and 2.45 in the boss fight; random 3.14 and 3.94.
- Deaths (third time downed) per era: sensible 0.62, random 7.49.
- Deed traits: % of eras in which someone earned it (sensible / random): Last standing 7% / 8%, Untouched 33% / 0%, Veteran 38% / 0%, Savior 65% / 46%, Giantslayer 71% / 2%, Avenger 80% / 39%, Scarred 99% / 100%.
- Deed traits earned per era (all fighters, Scarred not counted): sensible 4.2, random 1.3.

Damage share by class: the average share of its squad's damage a fighter of that class deals in a battle (an even split of five is 20%), both bots pooled. "Picked in play" counts fighters whose class was chosen during the era (the target); "all" adds the starting fighters, whose classes and earlier cards are filled in by the setup; "sensible" is the sensible bot alone (picked in play). Actions per battle: how often a fighter of that class takes each action (basic attack, discipline ability, gift ability, class active), both bots pooled. Dual-domain fighters are left out of the table.

| Class | Share, picked in play | Share, all | Share, sensible | Battles (in play) | Basic / discipline / gift / active per battle | Kills per battle |
|---|---|---|---|---|---|---|
| Galeshot | 24.0% | 36.0% | 21.6% (58) | 188 | 2.7 / 1.8 / 0.9 / 0.0 | 0.31 |
| Emberhawk | 24.0% | 26.4% | 27.6% (426) | 1165 | 2.2 / 0.6 / 0.6 / 1.7 | 0.38 |
| Stormcaller | 22.7% | 29.7% | - | 155 | 2.4 / 1.2 / 1.0 / 1.1 | 0.15 |
| Flameblade | 22.4% | 24.8% | - | 666 | 2.6 / 1.3 / 1.4 / 0.0 | 0.18 |
| Stormblade | 22.2% | 28.8% | 7.8% (1) | 165 | 2.5 / 1.2 / 1.3 / 0.0 | 0.13 |
| Flamedancer | 20.9% | 25.1% | 3.9% (1) | 764 | 2.2 / 1.0 / 1.1 / 1.0 | 0.13 |
| Tempest | 20.6% | 23.5% | 17.3% (172) | 304 | 3.1 / 2.4 / 0.7 / 0.0 | 0.50 |
| Pyromancer | 20.2% | 21.2% | 18.7% (3750) | 4537 | 2.9 / 0.4 / 0.2 / 2.4 | 0.52 |
| Berserker | 20.2% | 25.8% | 21.0% (1604) | 2269 | 1.8 / 2.3 / 0.3 / 0.0 | 0.44 |
| Frostblade | 19.8% | 23.3% | 11.4% (23) | 306 | 3.0 / 1.5 / 1.3 / 0.0 | 0.24 |
| Cryomancer | 19.4% | 22.9% | 15.8% (272) | 619 | 2.9 / 1.0 / 0.7 / 1.5 | 0.30 |
| Shatterbow | 19.2% | 23.3% | 19.4% (56) | 337 | 2.1 / 1.4 / 0.8 / 0.9 | 0.17 |
| Raider | 18.8% | 22.8% | 17.6% (220) | 371 | 1.6 / 0.6 / 0.3 / 1.3 | 0.27 |
| Immolator | 18.3% | 21.6% | - | 712 | 2.2 / 1.2 / 1.1 / 0.0 | 0.09 |
| Dawnblade | 17.9% | 20.0% | 14.2% (6) | 541 | 3.2 / 1.7 / 1.7 / 0.0 | 0.20 |
| Frostfang | 17.2% | 22.4% | 16.5% (167) | 524 | 2.7 / 2.0 / 1.0 / 0.0 | 0.25 |
| Warden | 14.7% | 15.9% | 14.1% (691) | 969 | 1.9 / 1.9 / 0.3 / 0.0 | 0.30 |
| Paladin | 13.4% | 12.1% | 15.7% (759) | 1196 | 2.0 / 1.9 / 0.3 / 0.5 | 0.36 |
| Thunderlord | 12.8% | 19.5% | 10.3% (461) | 577 | 3.5 / 0.6 / 0.7 / 0.0 | 0.36 |
| Avalanche | 12.2% | 17.4% | - | 297 | 2.4 / 1.2 / 1.3 / 0.0 | 0.07 |
| Dawnbow | 12.0% | 15.0% | - | 540 | 3.1 / 1.6 / 1.5 / 0.0 | 0.12 |
| Templar | 11.2% | 12.4% | 10.8% (1776) | 2313 | 4.1 / 1.9 / 0.4 / 0.0 | 0.57 |
| Cleric | 10.5% | 12.8% | 8.4% (330) | 848 | 3.0 / 1.3 / 0.8 / 1.5 | 0.29 |
| Crusader | 7.8% | 9.6% | 6.4% (444) | 1002 | 4.0 / 1.1 / 0.9 / 0.0 | 0.29 |

Over 25% when starting fighters count: Galeshot 36%, Stormcaller 30%, Stormblade 29%, Emberhawk 26%, Berserker 26%, Flamedancer 25%. That comes from the setup's backfilled cards (Garrick, the starting Berserker, begins with about +35 Might from a training card at every Seasoned age), not from the class.

Sample fight log (seed 1, sensible bot, year 7: the first ordinary fight with a down), every action as the log gives it:

> Year 7: 4 foes, stronger than usual. The squad has 3 points.  
> Round 1: Elinor: Aimed Shot on the first foe (the first foe 73, the first foe 38). Points 2.  
> Round 1: Tamsin: Flurry on the first foe (the first foe 35, the first foe 37; the first foe is Slowed; the first foe is Frozen). Points 1.  
> Round 1: The second foe hits Roderick for 19.  
> Round 1: The fourth foe hits Edmund for 19.  
> Round 1: Isolde: Flurry on the first foe (the first foe 42 shatter, the first foe 21; heals Edmund 9). Points 0.  
> Round 1: The third foe hits Edmund for 23.  
> Round 1: Roderick: Attack on the first foe (the first foe 33). Points 1.  
> Round 1: Edmund: Attack on the first foe (the first foe 9; heals themself 8). Points 2.  
> Round 1: The first foe hits Edmund for 17.  
> Round 2: Elinor: Aimed Shot on the first foe (the first foe 66, the first foe 30, killed). Points 1.  
> Round 2: Tamsin: Flurry on the second foe (the second foe 35, the second foe 32; the second foe is Slowed; the second foe is Frozen). Points 0.  
> Round 2: The second foe is Frozen and skips its turn.  
> Round 2: The fourth foe hits Roderick for 24.  
> Round 2: Isolde: Attack on the second foe (the second foe 12; heals Edmund 9). Points 1.  
> Round 2: The third foe hits Elinor for 24.  
> Round 2: Roderick: Spellstrike on the second foe (the second foe 84). Points 0.  
> Round 2: Edmund: Attack on the second foe (the second foe 7; heals themself 8; heals Elinor 8). Points 1.  
> Round 3: Elinor: Aimed Shot on the second foe (the second foe 82, the second foe 36). Points 0.  
> Round 3: Tamsin: Attack on the second foe (the second foe 15; the second foe is Slowed). Points 1.  
> Round 3: The fourth foe hits Isolde for 20.  
> Round 3: Isolde: Flurry on the second foe (the second foe 23, the second foe 26; heals themself 9; heals Edmund 9; heals Elinor 9). Points 0.  
> Round 3: The third foe hits Elinor for 18.  
> Round 3: Roderick: Attack on the second foe (the second foe 20, killed). Points 1.  
> Round 3: Edmund: Attack on the third foe (the third foe 8; heals themself 8; heals Isolde 8; heals Elinor 8). Points 2.  
> Round 4: Elinor: Aimed Shot on the third foe (the third foe 73, the third foe 41). Points 1.  
> Round 4: Tamsin: Flurry on the third foe (the third foe 40, the third foe 38; the third foe is Slowed; the third foe is Frozen). Points 0.  
> Round 4: The fourth foe hits Edmund for 24.  
> Round 4: Isolde: Attack on the third foe (the third foe 26 shatter; heals themself 3; heals Edmund 9; heals Elinor 9). Points 1.  
> Round 4: The third foe hits Roderick for 17.  
> Round 4: Roderick: Spellstrike on the third foe (the third foe 131 crit). Points 0.  
> Round 4: Edmund: Attack on the third foe (the third foe 7; heals themself 8; heals Elinor 8). Points 1.  
> Round 5: Elinor: Aimed Shot on the fourth foe (the fourth foe 87 crit, the fourth foe 30). Points 0.  
> Round 5: Tamsin: Attack on the third foe (the third foe 20, killed). Points 1.  
> Round 5: The fourth foe hits Roderick for 20.  
> Round 5: Roderick is downed.  
> Round 5: Isolde: Flurry on the fourth foe (the fourth foe 23, the fourth foe 29; heals Edmund 9). Points 0.  
> Round 5: Edmund: Attack on the fourth foe (the fourth foe 9; heals themself 6). Points 1.  
> Round 6: Elinor: Aimed Shot on the fourth foe (the fourth foe 67, the fourth foe 62 crit). Points 0.  
> Round 6: Tamsin: Attack on the fourth foe (the fourth foe 20; the fourth foe is Slowed). Points 1.  
> Round 6: Isolde: Flurry on the fourth foe (the fourth foe 24, the fourth foe 24, killed). Points 0.  
> Won in round 6.  

The same fight as the report the cards read:

> Year 7: 4 foes, stronger than usual.  
> Round 5: Roderick was downed by the fourth foe.  
> Round 6: Isolde killed the fourth foe, avenging Roderick.  
> Won in 6 rounds.  
> Kills: Isolde 1, Elinor 1, Roderick 1, Tamsin 1.  
> Downed: Roderick.  

The boss fight of the same era (year 10, won):

> Year 10: the boss and 2 lesser foes. The squad has 3 points.  
> Round 1: Tamsin: Flurry on the boss (the boss 46, the boss 41; the boss is Slowed; the boss is Frozen). Points 2.  
> Round 1: Isolde: Flurry on the boss (the boss 44 shatter, the boss 34 crit). Points 1.  
> Round 1: The boss hits Edmund for 21.  
> Round 1: Corwin: Chain Lightning on the boss (the first foe 26 crit, the boss 15, the second foe 16). Points 0.  
> Round 1: Roderick: Attack on the first foe (the first foe 32). Points 1.  
> Round 1: The first foe hits Corwin for 21.  
> Round 1: The second foe hits Corwin for 17.  
> Round 1: Edmund: Flurry on the first foe (the first foe 20, the first foe 16; heals themself 9; heals Corwin 9). Points 0.  
> Round 2: Tamsin: Attack on the first foe (the first foe 18; the first foe is Slowed). Points 1.  
> Round 2: Isolde: Flurry on the first foe (the first foe 25, the first foe 26; heals Corwin 9). Points 0.  
> Round 2: The boss hits Tamsin for 24.  
> Round 2: The boss readies a heavy attack on Edmund.  
> Round 2: Corwin: Attack on the first foe (the first foe 10). Points 1.  
> Round 2: Roderick: Spellstrike on the first foe (the first foe 111 crit). Points 0.  
> Round 2: The second foe hits Roderick for 16.  
> Round 2: Edmund: Attack on the first foe (the first foe 10, killed; heals themself 9; heals Roderick 9; heals Corwin 9). Points 1.  
> Round 3: Tamsin: Flurry on the boss (the boss 41, the boss 48; the boss is Slowed; the boss is Frozen). Points 0.  
> Round 3: Isolde: Attack on the boss (the boss 26 shatter; heals Corwin 9; heals Tamsin 9). Points 1.  
> Round 3: The boss's heavy attack hits Edmund for 56.  
> Round 3: Corwin: Flurry on the boss (the boss 23, the boss 25). Points 0.  
> Round 3: Roderick: Attack on the boss (the boss 32). Points 1.  
> Round 3: The second foe hits Roderick for 19.  
> Round 3: Edmund: Flurry on the boss (the boss 18, the boss 21; heals themself 9; heals Roderick 9; heals Corwin 2). Points 0.  
> Round 4: Tamsin: Attack on the boss (the boss 18; the boss is Slowed). Points 1.  
> Round 4: Isolde: Flurry on the boss (the boss 24, the boss 25; heals Tamsin 9). Points 0.  
> Round 4: Corwin: Attack on the boss (the boss 9). Points 1.  
> Round 4: Roderick: Spellstrike on the boss (the boss 80). Points 0.  
> Round 4: The second foe hits Isolde for 17.  
> Round 4: Edmund: Attack on the boss (the boss 10; heals themself 9; heals Roderick 9). Points 1.  
> Round 4: The boss hits Isolde for 24.  
> Round 5: Tamsin: Flurry on the boss (the boss 48, the boss 40; the boss is Slowed; the boss is Frozen). Points 0.  
> Round 5: Isolde: Attack on the boss (the boss 39 crit shatter; heals themself 9; heals Tamsin 6). Points 1.  
> Round 5: The boss hits Roderick for 19.  
> Round 5: The boss readies a heavy attack on Tamsin.  
> Round 5: Corwin: Flurry on the boss (the boss 23, the boss 18). Points 0.  
> Round 5: Roderick: Attack on the boss (the boss 28). Points 1.  
> Round 5: Corwin dodges the second foe.  
> Round 5: Corwin strikes back for free: the second foe 10.  
> Round 5: Edmund: Flurry on the boss (the boss 28 crit, the boss 16; heals themself 9; heals Roderick 9). Points 0.  
> Round 6: Tamsin: Attack on the boss (the boss 19; the boss is Slowed). Points 1.  
> Round 6: Isolde: Flurry on the boss (the boss 39 crit, the boss 25; heals themself 9). Points 0.  
> Round 6: Corwin: Attack on the boss (the boss 12). Points 1.  
> Round 6: Roderick: Spellstrike on the boss (the boss 130 crit). Points 0.  
> Round 6: The second foe hits Isolde for 18.  
> Round 6: Edmund: Attack on the boss (the boss 9; heals themself 9; heals Roderick 9). Points 1.  
> Round 6: The boss's heavy attack hits Tamsin for 72.  
> Round 6: Tamsin is downed.  
> Round 7: Isolde: Flurry on the boss (the boss 22, the boss 29; heals themself 9; heals Edmund 9). Points 0.  
> Round 7: The boss hits Edmund for 27.  
> Round 7: Corwin: Attack on the boss (the boss 12). Points 1.  
> Round 7: Roderick: Spellstrike on the boss (the boss 68). Points 0.  
> Round 7: The second foe hits Edmund for 14.  
> Round 7: Edmund: Attack on the boss (the boss 10; heals themself 9; heals Roderick 9). Points 1.  
> Round 8: Isolde: Flurry on the boss (the boss 27, the boss 24; heals themself 9; heals Edmund 9). Points 0.  
> Round 8: The boss hits Roderick for 24.  
> Round 8: The boss readies a heavy attack on Roderick.  
> Round 8: Corwin: Attack on the boss (the boss 9). Points 1.  
> Round 8: Roderick: Attack on the boss (the boss 20, killed). Points 2.  
> Round 8: Corwin dodges the second foe.  
> Round 8: Corwin strikes back for free: the second foe 11.  
> Round 8: Edmund: Flurry on the second foe (the second foe 19, the second foe 21; heals themself 9; heals Roderick 9). Points 1.  
> Round 9: Isolde: Flurry on the second foe (the second foe 25, the second foe 23; heals themself 9; heals Edmund 9). Points 0.  
> Round 9: Corwin: Attack on the second foe (the second foe 10). Points 1.  
> Round 9: Roderick: Spellstrike on the second foe (the second foe 85). Points 0.  
> Round 9: The second foe hits Roderick for 20.  
> Round 9: Edmund: Attack on the second foe (the second foe 10; heals themself 9; heals Roderick 9). Points 1.  
> Round 10: Isolde: Flurry on the second foe (the second foe 26, the second foe 27; heals themself 9; heals Edmund 9). Points 0.  
> Round 10: Corwin: Attack on the second foe (the second foe 10, killed). Points 1.  
> Won in round 10.  

## How long a year takes (reading-time estimate)

*(my call)* Seconds per screen from `ui.time` in data.js: a card 10 s (the pitch: "about ten seconds"), a Continue-only card 4 s, the class card 20 s, plus 5 s for the reveal beat on The gift wakes and Coming of age, the lineup 15 s, the battle report 10 s. Summed over the cards each year actually showed in 200 sensible-bot eras.

- Average year: 88 s (target 60-90 s, Brian 2026-12-06). 10% of years take 59 s or less, 10% take 125 s or more; the longest 137 s.
- A whole 10-year era's cards: about 15 minutes. With the fights (turn-time estimate) a year takes about 5.8 minutes (10% of years 3.7 or less, 10% 8.4 or more) and the era about 58 minutes (the pitch's manual combat test: "about an hour").

## Report only: picks that look automatic (sensible bot, current numbers)

For each card, how often the sensible bot takes each kind of option when it is offered. A kind taken more than 70% of the time it is offered (where an even three-way split is 33%) means that pick is close to automatic: a sign the card needs a real trade-off. No-pick cards (Wed or parted, Downed) are left out.

- **First steps**: wild 60%, road 34%, hearth 33%, library 32%, yard 31%, elders 10%.
- **Seasoned**: deed 40%, rank 39%, general 36%, training 25%.
- **Spoils** (looks automatic): banners 90%, whetstones 40%, scouts 3%, bandages 0%.
- **The gift wakes**: elder 58%, sword 42%, hunt 30%, drill 24%, scholar 14%.
- **Coming of age**: mage 38%, warrior 27%, duelist 19%, battlemage 9%, archer 5%, spellblade 1%.
- **Who steps down**: oldest2 41%, oldest1 41%, oldest3 17%.
- **Squire year**: might 36%, gift 34%, vigor 33%, finesse 31%.
- **Another child**: notnow 50%, father 46%, mother 4%.
- **Growing close** (looks automatic): together 85%, apart 15%.
- **A child is born** (looks automatic): mother 70%, father 30%.
- **Mastery** (looks automatic): paragon 85%, signature 29%, secondwind 19%, teacher 0%.
- **Recruiting drive**: mage 63%, battlemage 41%, duelist 39%, warrior 25%, archer 22%, spellblade 13%.

Overall, 21% of the sensible bot's picks went to an option kind it takes more than 70% of the time it is offered.

## Report only: bred cycles over 80 years (sensible bot, 200 campaigns)

Children on the starting roster count as cycle 0 (steered, not bred). Cycle 1 is the first child the player breeds; cycle 2 is a child of a cycle-1 parent, and so on. The pitch expects a pushed line to reach cycle 4 (born around year 55, fighting from year 71).

- Deepest cycle born per campaign: cycle 1 in 18%, cycle 2 in 68%, cycle 3 in 14%, cycle 4 in 1%.
- Cycle 1: first born around year 5, first comes of age around year 21 (pitch: born 1, fights from 17).
- Cycle 2: first born around year 31, first comes of age around year 47 (pitch: born 19, fights from 35).
- Cycle 3: first born around year 52, first comes of age around year 67 (pitch: born 37, fights from 53).
- Cycle 4: first born around year 68 (pitch: born 55, fights from 71).
- Boss wins across the 8 eras (sensible): era 1 67%, era 2 43%, era 3 28%, era 4 5%, era 5 2%, era 6 0%, era 7 0%, era 8 0%. Later eras use a placeholder step-up (`era.eraStep`).

Run time 122 s.
