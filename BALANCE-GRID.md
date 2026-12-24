# The grid fight: balance

Written by `npm run grid` (200 fights a line, new starting squares each time). These say where the fight may be hollow, not whether it is fun.

- **Nearest** always hits the nearest enemy, with its ability when that is ready, from the first square it finds.
- **Greedy** takes the best order it can see and never thinks about the enemy's answer.
- **Planner** plays the enemy's answer in its head before each order.
- **Planner, blind** is the same player, but cannot see which side a hit comes from.
- Minutes are an estimate: 10 seconds a person for each order, 35 seconds placing, and the time things take to play out at 1× speed.

| Board | Player | Wins | Turns | Still up (of 4) | Minutes | Hits from the side | From behind | Share of damage that is the side and behind bonus | Ability used the first time it could be |
|---|---|---|---|---|---|---|---|---|---|
| The Shield Wall | Nearest | 0% | 5.6 | 0.0 | 4.0 | 12% | 12% | 10% | 97% |
| The Shield Wall | Greedy | 76% | 8.7 | 1.2 | 5.2 | 22% | 52% | 24% | 88% |
| The Shield Wall | Planner, blind | 94% | 7.8 | 2.3 | 5.5 | 45% | 16% | 16% | 93% |
| The Shield Wall | Planner | 97% | 6.8 | 3.0 | 5.2 | 32% | 36% | 21% | 91% |
| The Shield Wall | Planner, with no bonus for side or behind | 95% | 10.1 | 2.0 | 6.5 | 47% | 20% | 0% | 91% |
| The Night Pack | Nearest | 7% | 6.8 | 0.1 | 4.8 | 12% | 4% | 5% | 100% |
| The Night Pack | Greedy | 86% | 7.3 | 1.7 | 4.9 | 20% | 40% | 20% | 87% |
| The Night Pack | Planner, blind | 68% | 7.6 | 1.6 | 5.1 | 22% | 11% | 9% | 94% |
| The Night Pack | Planner | 87% | 7.3 | 2.1 | 5.0 | 27% | 30% | 17% | 91% |
| The Night Pack | Planner, with no bonus for side or behind | 95% | 8.0 | 2.5 | 5.6 | 23% | 12% | 0% | 92% |
| The Brute | Nearest | 4% | 9.4 | 0.1 | 6.0 | 23% | 8% | 11% | 87% |
| The Brute | Greedy | 100% | 8.0 | 3.3 | 6.1 | 33% | 42% | 24% | 90% |
| The Brute | Planner, blind | 84% | 9.0 | 2.8 | 6.5 | 36% | 17% | 16% | 90% |
| The Brute | Planner | 97% | 8.9 | 2.9 | 6.3 | 34% | 35% | 21% | 87% |
| The Brute | Planner, with no bonus for side or behind | 99% | 9.5 | 3.9 | 7.8 | 38% | 20% | 0% | 91% |

## The grid era

25 eras. The same four fighters in the same fight, once with each player; the family goes on from Greedy's result.

| Fight | Nearest wins | Greedy wins | Planner wins | Turns (Planner) | Minutes (Planner) | Still up (Planner) |
|---|---|---|---|---|---|---|
| All years | 19% | 87% | 88% | 7.4 | 5.2 | 2.6 |
| Year 1 | 24% | 100% | 100% | 6.1 | 4.6 | 3.1 |
| Year 2 | 20% | 88% | 92% | 6.9 | 4.9 | 2.7 |
| Year 3 | 28% | 96% | 88% | 7.3 | 5.3 | 2.7 |
| Year 4 | 20% | 92% | 80% | 7.2 | 5.2 | 2.2 |
| Year 5 | 8% | 92% | 92% | 7.2 | 5.3 | 2.9 |
| Year 6 | 12% | 84% | 84% | 7.3 | 5.1 | 2.3 |
| Year 7 | 28% | 80% | 88% | 7.9 | 5.5 | 2.6 |
| The Warlord (year 8) | 12% | 64% | 76% | 9.0 | 5.9 | 2.1 |
| The Shades | 24% | 96% | 88% | 6.5 | 4.6 | 2.5 |
| The Firing Line | 12% | 92% | 100% | 6.5 | 4.9 | 3.2 |
| Two Brutes | 16% | 80% | 84% | 8.2 | 6.0 | 2.6 |
| The Coven | 36% | 92% | 72% | 6.3 | 4.3 | 2.1 |
| The Shield Wall | 0% | 88% | 92% | 7.3 | 5.4 | 2.8 |
| The Brute | 24% | 92% | 96% | 7.7 | 5.9 | 3.2 |
| The Night Pack | 28% | 92% | 92% | 7.4 | 5.0 | 2.2 |
| The Warlord | 12% | 64% | 76% | 9.0 | 5.9 | 2.1 |

- Planner's hits from the side 32%, from behind 34%; that bonus is 19% of the damage. The ability is used the first time it could be 92% of the time.
- An era is about 58 to 70 minutes: eight fights of about 5.2 minutes, and 49 cards. An estimate: the fights as above, 30 seconds to read the page after each, and from a quick 15 to a careful 30 seconds a choice.
- The strongest four are the same as the year before in 14% of years.
