# The grid fight: balance

Written by `npm run grid` (100 fights a line, new starting squares each time). These say where the fight may be hollow, not whether it is fun.

- **Nearest** always hits the nearest enemy, with its ability when that is ready, from the first square it finds.
- **Greedy** takes the best order it can see and never thinks about the enemy's answer.
- **Planner** plays the enemy's answer in its head before each order.
- **Planner, blind** is the same player, but cannot see which side a hit comes from.
- Minutes are an estimate: 10 seconds a person for each order, 35 seconds placing, and the time things take to play out at 1× speed.

| Board | Player | Wins | Turns | Still up (of 4) | Minutes | Hits from the side | From behind | Share of damage that is the side and behind bonus | Ability used the first time it could be |
|---|---|---|---|---|---|---|---|---|---|
| The Shield Wall | Nearest | 4% | 4.3 | 0.0 | 3.0 | 16% | 14% | 11% | 96% |
| The Shield Wall | Greedy | 92% | 4.3 | 2.0 | 3.0 | 19% | 43% | 20% | 91% |
| The Shield Wall | Planner, blind | 90% | 4.8 | 1.6 | 3.2 | 38% | 18% | 15% | 86% |
| The Shield Wall | Planner | 92% | 4.2 | 1.9 | 3.0 | 24% | 37% | 19% | 84% |
| The Shield Wall | Planner, with no bonus for side or behind | 90% | 5.0 | 1.9 | 3.5 | 40% | 17% | 0% | 84% |
| The Night Pack | Nearest | 49% | 4.2 | 0.9 | 3.1 | 21% | 6% | 6% | 99% |
| The Night Pack | Greedy | 100% | 3.2 | 3.0 | 2.8 | 16% | 21% | 12% | 79% |
| The Night Pack | Planner, blind | 94% | 3.5 | 2.4 | 2.9 | 11% | 14% | 7% | 74% |
| The Night Pack | Planner | 100% | 3.2 | 2.8 | 2.8 | 16% | 21% | 11% | 76% |
| The Night Pack | Planner, with no bonus for side or behind | 100% | 3.4 | 2.9 | 2.9 | 13% | 15% | 0% | 75% |
| The Brute | Nearest | 22% | 6.1 | 0.3 | 3.7 | 26% | 13% | 14% | 80% |
| The Brute | Greedy | 92% | 5.4 | 2.0 | 3.6 | 24% | 42% | 22% | 61% |
| The Brute | Planner, blind | 64% | 5.8 | 1.2 | 3.7 | 39% | 16% | 15% | 68% |
| The Brute | Planner | 98% | 5.0 | 2.3 | 3.5 | 33% | 36% | 21% | 65% |
| The Brute | Planner, with no bonus for side or behind | 98% | 5.2 | 2.6 | 4.0 | 32% | 21% | 0% | 75% |

## The grid era

13 eras. The same four fighters in the same fight, once with each player; the family goes on from Greedy's result.

| Fight | Nearest wins | Greedy wins | Planner wins | Turns (Planner) | Minutes (Planner) | Still up (Planner) |
|---|---|---|---|---|---|---|
| All years | 26% | 91% | 90% | 4.3 | 3.2 | 2.2 |
| Year 1 | 46% | 100% | 85% | 3.3 | 2.7 | 2.5 |
| Year 2 | 31% | 92% | 100% | 4.1 | 3.0 | 2.2 |
| Year 3 | 15% | 92% | 92% | 4.6 | 3.3 | 2.1 |
| Year 4 | 54% | 100% | 92% | 4.1 | 3.2 | 2.5 |
| Year 5 | 23% | 92% | 77% | 4.5 | 3.2 | 1.7 |
| Year 6 | 15% | 92% | 92% | 4.5 | 3.1 | 1.9 |
| Year 7 | 15% | 77% | 100% | 4.4 | 3.3 | 2.4 |
| The Warlord (year 8) | 8% | 85% | 85% | 5.2 | 3.6 | 2.0 |
| The Shades | 31% | 92% | 69% | 3.9 | 2.9 | 1.7 |
| The Firing Line | 23% | 100% | 100% | 4.1 | 3.0 | 2.2 |
| Two Brutes | 31% | 85% | 100% | 4.8 | 3.4 | 2.1 |
| The Coven | 23% | 100% | 100% | 4.0 | 2.9 | 2.2 |
| The Shield Wall | 15% | 92% | 100% | 4.4 | 3.1 | 2.3 |
| The Brute | 31% | 92% | 85% | 4.8 | 3.6 | 2.5 |
| The Night Pack | 46% | 85% | 85% | 3.4 | 2.8 | 2.4 |
| The Warlord | 8% | 85% | 85% | 5.2 | 3.6 | 2.0 |

- Planner's hits from the side 28%, from behind 33%; that bonus is 18% of the damage. The ability is used the first time it could be 71% of the time.
- An era is about 42 to 54 minutes: eight fights of about 3.2 minutes, and 49 cards. An estimate: the fights as above, 30 seconds to read the page after each, and from a quick 15 to a careful 30 seconds a choice.
- The strongest four are the same as the year before in 15% of years.
