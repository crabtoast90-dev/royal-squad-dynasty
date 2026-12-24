# The grid fight: balance

Written by `npm run grid` (40 fights a line, new starting squares each time). These say where the fight may be hollow, not whether it is fun.

- **Nearest** always hits the nearest enemy, with its ability when that is ready, from the first square it finds.
- **Greedy** takes the best order it can see and never thinks about the enemy's answer.
- **Planner** plays the enemy's answer in its head before each order.
- **Planner, blind** is the same player, but cannot see which side a hit comes from.
- Minutes are an estimate: 10 seconds a person for each order, 35 seconds placing, and the time things take to play out at 1× speed.

| Board | Player | Wins | Turns | Still up (of 4) | Minutes | Hits from the side | From behind | Share of damage that is the side and behind bonus | Ability used the first time it could be |
|---|---|---|---|---|---|---|---|---|---|
| The Shield Wall | Nearest | 0% | 5.8 | 0.0 | 4.1 | 16% | 12% | 11% | 92% |
| The Shield Wall | Greedy | 70% | 8.7 | 1.4 | 5.3 | 20% | 56% | 24% | 91% |
| The Shield Wall | Planner, blind | 75% | 8.8 | 1.5 | 5.7 | 46% | 16% | 15% | 93% |
| The Shield Wall | Planner | 100% | 8.1 | 2.4 | 5.5 | 35% | 35% | 20% | 91% |
| The Shield Wall | Planner, with no bonus for side or behind | 90% | 9.4 | 2.2 | 6.5 | 46% | 18% | 0% | 93% |
| The Night Pack | Nearest | 5% | 6.8 | 0.1 | 4.7 | 16% | 4% | 5% | 100% |
| The Night Pack | Greedy | 80% | 6.8 | 1.9 | 4.7 | 20% | 36% | 19% | 92% |
| The Night Pack | Planner, blind | 65% | 7.6 | 1.4 | 5.2 | 19% | 13% | 9% | 93% |
| The Night Pack | Planner | 90% | 6.8 | 2.5 | 5.0 | 24% | 29% | 17% | 97% |
| The Night Pack | Planner, with no bonus for side or behind | 85% | 8.4 | 2.0 | 5.7 | 24% | 11% | 0% | 93% |
| The Brute | Nearest | 13% | 10.3 | 0.3 | 6.5 | 25% | 5% | 10% | 89% |
| The Brute | Greedy | 95% | 8.7 | 2.6 | 6.2 | 37% | 38% | 23% | 88% |
| The Brute | Planner, blind | 100% | 8.4 | 3.5 | 6.6 | 40% | 17% | 16% | 92% |
| The Brute | Planner | 100% | 8.3 | 3.4 | 6.3 | 36% | 35% | 22% | 89% |
| The Brute | Planner, with no bonus for side or behind | 100% | 9.6 | 4.0 | 7.8 | 39% | 19% | 0% | 94% |

## The grid era

5 eras. The same four fighters in the same fight, once with each player; the family goes on from Greedy's result.

| Fight | Nearest wins | Greedy wins | Planner wins | Turns (Planner) | Minutes (Planner) | Still up (Planner) |
|---|---|---|---|---|---|---|
| All years | 18% | 73% | 93% | 7.6 | 5.5 | 2.7 |
| Year 1 | 20% | 80% | 100% | 7.6 | 4.9 | 2.6 |
| Year 2 | 20% | 100% | 100% | 6.4 | 5.0 | 3.4 |
| Year 3 | 20% | 60% | 80% | 7.0 | 5.0 | 2.6 |
| Year 4 | 40% | 80% | 80% | 7.0 | 5.1 | 2.4 |
| Year 5 | 0% | 80% | 100% | 8.8 | 5.6 | 2.4 |
| Year 6 | 20% | 80% | 100% | 7.0 | 5.4 | 3.0 |
| Year 7 | 0% | 40% | 80% | 8.4 | 6.1 | 2.2 |
| The Warlord (year 8) | 20% | 60% | 100% | 8.8 | 6.5 | 2.8 |
| The Shades | 20% | 80% | 100% | 7.6 | 4.8 | 2.2 |
| The Firing Line | 20% | 100% | 100% | 7.2 | 5.0 | 2.6 |
| Two Brutes | 40% | 80% | 80% | 8.8 | 6.4 | 2.8 |
| The Coven | 0% | 60% | 60% | 6.2 | 4.5 | 2.2 |
| The Shield Wall | 0% | 100% | 100% | 8.0 | 5.8 | 3.0 |
| The Brute | 40% | 80% | 100% | 7.0 | 5.8 | 3.6 |
| The Night Pack | 0% | 20% | 100% | 7.4 | 5.0 | 2.2 |
| The Warlord | 20% | 60% | 100% | 8.8 | 6.5 | 2.8 |

- Planner's hits from the side 32%, from behind 35%; that bonus is 20% of the damage. The ability is used the first time it could be 93% of the time.
- An era is about 72 minutes: eight fights of about 5.5 minutes and 48 cards. An estimate: 30 seconds a choice, 10 a card with nothing to choose, 30 to read the page after a fight. 66 to 77 from era to era.
- The strongest four are the same as the year before in 31% of years.
