# The grid fight: balance

Written by `npm run grid` (100 fights a line, new starting squares each time). These say where the fight may be hollow, not whether it is fun.

- **Nearest** always hits the nearest enemy, with its ability when that is ready, from the first square it finds.
- **Greedy** takes the best order it can see and never thinks about the enemy's answer.
- **Planner** plays the enemy's answer in its head before each order.
- **Planner, blind** is the same player, but cannot see which side a hit comes from.
- Minutes are an estimate: 10 seconds a person for each order, 35 seconds placing, and the time things take to play out at 1× speed.

| Board | Player | Wins | Turns | Still up (of 4) | Minutes | Hits from the side | From behind | Share of damage that is the side and behind bonus | Ability used the first time it could be |
|---|---|---|---|---|---|---|---|---|---|
| The Shield Wall | Nearest | 18% | 3.8 | 0.3 | 2.5 | 16% | 14% | 11% | 96% |
| The Shield Wall | Greedy | 74% | 3.6 | 1.5 | 2.3 | 23% | 31% | 16% | 90% |
| The Shield Wall | Planner, blind | 96% | 4.1 | 1.8 | 2.6 | 36% | 13% | 12% | 88% |
| The Shield Wall | Planner | 98% | 3.6 | 2.1 | 2.4 | 24% | 28% | 15% | 84% |
| The Shield Wall | Planner, with no bonus for side or behind | 100% | 3.6 | 2.7 | 2.7 | 37% | 14% | 0% | 88% |
| The Night Pack | Nearest | 4% | 2.5 | 0.0 | 2.1 | 14% | 5% | 3% | 100% |
| The Night Pack | Greedy | 22% | 2.8 | 0.4 | 2.2 | 20% | 16% | 10% | 92% |
| The Night Pack | Planner, blind | 48% | 3.5 | 1.0 | 2.4 | 18% | 7% | 5% | 84% |
| The Night Pack | Planner | 56% | 3.6 | 1.1 | 2.4 | 20% | 17% | 10% | 86% |
| The Night Pack | Planner, with no bonus for side or behind | 78% | 3.8 | 1.9 | 2.7 | 22% | 7% | 0% | 84% |
| The Brute | Nearest | 28% | 4.8 | 0.4 | 3.0 | 27% | 15% | 15% | 79% |
| The Brute | Greedy | 66% | 4.3 | 1.4 | 2.9 | 28% | 38% | 21% | 83% |
| The Brute | Planner, blind | 94% | 4.6 | 2.2 | 3.2 | 37% | 16% | 15% | 95% |
| The Brute | Planner | 94% | 4.5 | 2.1 | 3.0 | 36% | 31% | 20% | 87% |
| The Brute | Planner, with no bonus for side or behind | 88% | 5.4 | 1.8 | 3.4 | 36% | 20% | 0% | 92% |

## The grid era

13 eras. The same four fighters in the same fight, once with each player; the family goes on from Greedy's result.

| Fight | Nearest wins | Greedy wins | Planner wins | Turns (Planner) | Minutes (Planner) | Still up (Planner) |
|---|---|---|---|---|---|---|
| All years | 44% | 90% | 96% | 3.4 | 2.5 | 2.7 |
| Year 1 | 69% | 85% | 92% | 2.7 | 2.2 | 3.1 |
| Year 2 | 85% | 92% | 100% | 3.2 | 2.3 | 2.7 |
| Year 3 | 46% | 100% | 92% | 3.5 | 2.6 | 2.7 |
| Year 4 | 54% | 92% | 100% | 3.4 | 2.6 | 3.0 |
| Year 5 | 15% | 69% | 92% | 3.6 | 2.6 | 2.2 |
| Year 6 | 46% | 100% | 100% | 3.2 | 2.4 | 2.8 |
| Year 7 | 23% | 85% | 92% | 3.7 | 2.7 | 2.5 |
| The Warlord (year 8) | 15% | 100% | 100% | 4.1 | 2.7 | 2.6 |
| The Shades | 69% | 77% | 85% | 3.2 | 2.3 | 2.2 |
| The Firing Line | 38% | 100% | 100% | 2.5 | 2.1 | 3.3 |
| Two Brutes | 31% | 85% | 92% | 4.1 | 2.9 | 2.6 |
| The Coven | 69% | 100% | 100% | 3.0 | 2.2 | 2.8 |
| The Shield Wall | 38% | 85% | 100% | 3.0 | 2.4 | 3.1 |
| The Brute | 38% | 92% | 100% | 3.8 | 2.8 | 2.8 |
| The Night Pack | 54% | 85% | 92% | 3.6 | 2.5 | 2.2 |
| The Warlord | 15% | 100% | 100% | 4.1 | 2.7 | 2.6 |

- Planner's hits from the side 25%, from behind 27%; that bonus is 15% of the damage. The ability is used the first time it could be 88% of the time.
- An era is about 36 to 48 minutes: eight fights of about 2.5 minutes, and 49 cards. An estimate: the fights as above, 30 seconds to read the page after each, and from a quick 15 to a careful 30 seconds a choice.
- The strongest four are the same as the year before in 22% of years.
