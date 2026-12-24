# The grid fight: balance

Written by `npm run grid` (200 fights a line, new starting squares each time). These say where the fight may be hollow, not whether it is fun.

- **Nearest** always hits the nearest enemy, with its ability when that is ready, from the first square it finds.
- **Greedy** takes the best order it can see and never thinks about the enemy's answer.
- **Planner** plays the enemy's answer in its head before each order.
- **Planner, blind** is the same player, but cannot see which side a hit comes from.
- Minutes are an estimate: 10 seconds a person for each order, 35 seconds placing, and the time things take to play out at 1× speed.

| Board | Player | Wins | Turns | Still up (of 4) | Minutes | Hits from the side | From behind | Share of damage that is the side and behind bonus | Ability used the first time it could be |
|---|---|---|---|---|---|---|---|---|---|
| The Shield Wall | Nearest | 0% | 5.8 | 0.0 | 4.1 | 16% | 12% | 11% | 92% |
| The Shield Wall | Greedy | 71% | 8.5 | 1.4 | 5.3 | 21% | 54% | 24% | 91% |
| The Shield Wall | Planner, blind | 86% | 8.6 | 1.9 | 5.7 | 46% | 15% | 16% | 94% |
| The Shield Wall | Planner | 97% | 7.6 | 2.6 | 5.5 | 36% | 34% | 20% | 91% |
| The Shield Wall | Planner, with no bonus for side or behind | 93% | 9.7 | 2.2 | 6.6 | 46% | 19% | 0% | 92% |
| The Night Pack | Nearest | 7% | 7.0 | 0.1 | 4.8 | 15% | 4% | 5% | 100% |
| The Night Pack | Greedy | 83% | 7.0 | 1.7 | 4.7 | 18% | 40% | 19% | 90% |
| The Night Pack | Planner, blind | 60% | 7.4 | 1.5 | 5.1 | 20% | 14% | 10% | 93% |
| The Night Pack | Planner | 88% | 6.8 | 2.5 | 4.9 | 23% | 30% | 16% | 95% |
| The Night Pack | Planner, with no bonus for side or behind | 93% | 8.0 | 2.4 | 5.6 | 23% | 13% | 0% | 91% |
| The Brute | Nearest | 7% | 10.0 | 0.2 | 6.3 | 24% | 6% | 11% | 88% |
| The Brute | Greedy | 47% | 10.9 | 1.5 | 7.2 | 32% | 42% | 23% | 87% |
| The Brute | Planner, blind | 91% | 9.1 | 3.1 | 6.9 | 38% | 18% | 16% | 89% |
| The Brute | Planner | 93% | 8.5 | 3.0 | 6.3 | 38% | 35% | 22% | 87% |
| The Brute | Planner, with no bonus for side or behind | 97% | 9.8 | 3.8 | 7.9 | 37% | 20% | 0% | 91% |
