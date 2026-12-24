# Royal Squad: where it landed, and what needs rethinking

For the design chat. Written 2026-12-24, when Brian paused the prototype.
Play it: https://crabtoast90-dev.github.io/royal-squad-dynasty/

## The verdict

Brian, 2026-12-24, no score given:

> "We've spent a lot of time on iterations and while I think there is improvement, it isn't quite getting for me. I don't think on-rails out of combat flow is quite working, I think it's a fundamental mismatch with auto battler combat. This game isn't bad and some people would enjoy it, but it is not holding up and keeping my interest for the long haul which is what the premise of eras and generations is about, so we'll need to rethink things."

**The question for the design chat: what should the player be doing between fights, if it is not answering cards the game deals, so that raising a family over generations stays interesting?**

He played the version just before the final changes (listed at the end). He has not said what should replace the flow.

## How we got here

| Version | What it was | Brian |
|---|---|---|
| 20 years, simulated battles (Dec 7) | Cards on rails, five-a-side fights you barely influence | Fun 2.9, look 3.7 |
| Combat on its own (Dec 22) | Set up a squad, watch a fight with reactions | Fun 4.3, 4.6, then 4.7 (Kelly 4.5) |
| Eight-year era with those fights (Dec 23) | The two joined: cards, a setup, a real fight every year | Fun 4.2, then a tentative 4.4, then "decently fun" |
| The depth pass and four eras (Dec 23 to 24) | Far more to build with, and 32 years to do it in | No score; the verdict above |

The combat alone scored higher than any version with the dynasty around it.

## What it is now

- 32 years in four eras, one fight a year, a boss every eighth year. Losing never ends the run. About two hours by estimate.
- Each year the game deals about seven screens in its own order (pick one of three, mostly). Then the player picks 2 to 6 fighters, two rows, equipment and the order of three actions, and watches.
- Growth unlocks actions at 16, 20, 24 and 28. Everyone has a signature (42 of them), parents pass on genes, actions, signatures and heirlooms.
- Gold, a shop, equipment, one intensive training a year, seven enemy types with a clear answer to each, bonds between family members that fire in the fight.

## What the evidence says

**1. The choices matter. That was not enough.** Scripted players, 70 runs each on the final version:

| Player | Wins a normal year | Beats a boss |
|---|---|---|
| Picks cards and squads sensibly | 84% | 61% |
| Random cards, sensible squads | 57% | 28% |
| Sensible cards, random squads | 43% | 18% |
| Random everything | 26% | 4% |

Before the depth pass, random cards cost 7 points in a normal year. Now they cost 27. The depth pass did what it set out to do, and it still did not hold his interest. *(Claude's read)* So more impact, more content or better numbers on this same structure are unlikely to fix it.

**2. The player answers far more than they ask.** A run has about 215 dealt screens and 32 squad setups. Growth cards alone are about 49. Who to train, what to buy and who fights are theirs to decide; nearly everything else is which of three offers to take.

**3. The squad is still often the same question.** Fielding the strongest, one in front, is the best setup 52% of the time. The aim was a third or less, and no set of numbers we tried reached it.

**4. Builds add up; they do not take off.** A squad built around an epic signature gains about 20 points of win rate, the same as its parts added one by one. Only 3 of 11 builds were worth more together. There is little of the moment where a plan clicks.

**5. The generations barely get to exist.** Children were peaking lower than the first generation, so nothing was being surpassed. The last changes fix that. But even in the fourth era only about 3 in 100 fielded fighters are grandchildren (scripted players); the rest are children, founders and recruits. In a 32-year run, "generations" mostly means one handover.

## Why the pieces may not fit *(Claude's reading, for you to argue with)*

- An auto-battler takes away control during the fight, and usually pays it back with an open board between fights: you spend, reroll, sell, commit to a plan and change it. Here both halves are hands-off. The game drives the fight, and the game also drives the year.
- Cards about people arrive on the family's calendar (a birthday, a wedding), not when the player has a plan they are for. It is hard to pursue a build when you cannot go and look for its parts.
- Both halves are good at being watched. Reveals, births and reaction chains are moments that happen to you. Few moments are ones you made happen.

## What looks worth keeping

- **The fight and its screen.** The strongest scores in the project, and Brian on the era version: "I think this combat is working well."
- **People as the thing you build**: signatures, classes with a library of actions, and bonds that fire in the fight.
- **Enemy types with a readable answer.** Bringing the right answer is worth about 17 points of win rate.
- **The look between fights**, the portraits, and the reveals of children one stat at a time.

## Questions for the design chat

1. **Who drives the year?** If the player does, what do they spend: time, gold, people, favour? What do they give up?
2. **Is it the rails or the auto-battle?** He calls it a mismatch between the two, so either could change. The studio board already lists a version with grid tactics, untested.
3. **What is the plan a player carries across generations?** Something they could say out loud in year 3 and see come true in year 25.
4. **How long should a generation be?** Grandchildren need to arrive, grow up and fight while the player still cares.
5. **What is the smallest test?** The fight, the people and the enemies already work, so only the part between fights has to be new.

## The last changes, already live

Brian's four notes, built before pausing:

- **Intensive training** offers one of three actions, dealt like a growth moment.
- **Mark** happens at the start of the fight. The Hunter then aims every action at that enemy when they can, for 30% more damage. It keeps the usual 50% chance. It marks the boss, or else the enemy who hits hardest *(Claude's call)*.
- **The first boss** is easier, and bosses now follow how many you field. Before, four fighters faced the same boss Health as six.
- **The first generation** starts at about C and B. Children are born at least a grade above the better parent in every stat, and S is for the later eras.
