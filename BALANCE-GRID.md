# The grid fight: balance

Written by `npm run grid` (60 fights a line, new starting squares each time). These say where the fight may be hollow, not whether it is fun.

- **Nearest** always hits the nearest enemy, with its ability when that is ready, from the first square it finds.
- **Greedy** takes the best order it can see and never thinks about the enemy's answer.
- **Planner** plays the enemy's answer in its head before each order.
- **Planner, blind** is the same player, but cannot see which side a hit comes from.
- Minutes are an estimate: 10 seconds a person for each order, 35 seconds placing, and the time things take to play out at 1× speed.

| Board | Player | Wins | Turns | Still up (of 4) | Minutes | Hits from the side | From behind | Share of damage that is the side and behind bonus | Ability used the first time it could be |
|---|---|---|---|---|---|---|---|---|---|
| The Shield Wall | Nearest | 33% | 4.6 | 0.6 | 3.3 | 19% | 10% | 10% | 97% |
| The Shield Wall | Greedy | 100% | 3.1 | 2.6 | 2.6 | 31% | 30% | 19% | 67% |
| The Shield Wall | Planner, blind | 97% | 3.7 | 2.0 | 2.8 | 39% | 10% | 13% | 67% |
| The Shield Wall | Planner | 100% | 3.0 | 3.1 | 2.6 | 37% | 25% | 17% | 69% |
| The Shield Wall | Planner, with no bonus for side or behind | 100% | 3.1 | 2.8 | 2.8 | 42% | 13% | 0% | 67% |
| The Night Pack | Nearest | 20% | 3.6 | 0.5 | 3.0 | 17% | 6% | 5% | 100% |
| The Night Pack | Greedy | 93% | 3.5 | 2.2 | 2.9 | 19% | 22% | 12% | 72% |
| The Night Pack | Planner, blind | 73% | 3.5 | 1.5 | 2.9 | 12% | 14% | 7% | 76% |
| The Night Pack | Planner | 67% | 3.5 | 1.3 | 2.9 | 19% | 27% | 15% | 76% |
| The Night Pack | Planner, with no bonus for side or behind | 100% | 3.3 | 2.7 | 3.0 | 14% | 16% | 0% | 77% |
| The Brute | Nearest | 85% | 5.6 | 1.6 | 3.7 | 26% | 12% | 13% | 80% |
| The Brute | Greedy | 100% | 4.1 | 2.9 | 3.1 | 24% | 36% | 20% | 47% |
| The Brute | Planner, blind | 100% | 4.1 | 2.6 | 3.2 | 40% | 13% | 15% | 50% |
| The Brute | Planner | 100% | 3.4 | 3.1 | 2.9 | 33% | 27% | 18% | 44% |
| The Brute | Planner, with no bonus for side or behind | 100% | 3.4 | 3.5 | 3.2 | 24% | 20% | 0% | 49% |

## The missions

Six (or fewer) plain fighters of level 3 on the large maps, 6 fights a line, another enemy each time.

| Mission | Player | Wins | Turns | Still up | Minutes |
|---|---|---|---|---|---|
| Break the camps | Nearest | 0% | 7.8 | 0.0 of 5 | 6.9 |
| Break the camps | Greedy | 67% | 8.8 | 1.7 of 5 | 7.0 |
| Take the Captain | Nearest | 50% | 11.2 | 0.7 of 4 | 6.9 |
| Take the Captain | Greedy | 83% | 7.5 | 1.7 of 4 | 5.8 |
| Rescue | Nearest | 0% | 8.3 | 2.3 of 5 | 7.1 |
| Rescue | Greedy | 100% | 6.5 | 3.7 of 5 | 6.1 |
| The Warlord | Nearest | 17% | 11.3 | 0.7 of 6 | 10.8 |
| The Warlord | Greedy | 50% | 7.7 | 1.5 of 6 | 7.8 |

## The grid era

16 eras. The same fighters in the same fight, once with each player; the family goes on from Greedy's result. All but the first two columns are Greedy's.

| Fight | Nearest wins | Greedy wins | Turns | Minutes | Still up | Yours struck twice | Theirs did | Levels gained: the most | The others |
|---|---|---|---|---|---|---|---|---|---|
| All fights | 22% | 86% | 7.4 | 6.7 | 2.7 of 5.0 | 11.2 | 0.8 | +3.3 | +1.6 |
| Year 2 | 19% | 94% | 7.2 | 6.0 | 2.9 of 4.7 | 9.8 | 1.7 | +2.0 | +1.0 |
| Year 4 | 25% | 94% | 7.5 | 6.6 | 2.9 of 4.6 | 10.4 | 0.4 | +3.4 | +1.7 |
| Year 6 | 13% | 81% | 7.9 | 6.6 | 2.6 of 4.8 | 9.9 | 0.8 | +3.6 | +1.9 |
| Year 8 | 31% | 75% | 6.9 | 7.5 | 2.4 of 5.9 | 14.8 | 0.5 | +4.0 | +1.8 |
| Break the camps | 0% | 81% | 10.1 | 8.0 | 2.6 of 5.0 | 10.8 | 1.0 | +3.4 | +1.8 |
| Rescue | 19% | 94% | 6.4 | 6.1 | 3.6 of 5.0 | 11.2 | 1.7 | +2.8 | +1.6 |
| Take the Captain | 38% | 94% | 6.1 | 5.2 | 2.3 of 4.0 | 8.1 | 0.2 | +2.8 | +1.3 |
| The Warlord | 31% | 75% | 6.9 | 7.5 | 2.4 of 5.9 | 14.8 | 0.5 | +4.0 | +1.8 |
| The Brutes | 33% | 89% | 7.1 | 6.6 | 2.6 of 4.9 | 17.3 | 0.0 | +3.3 | +1.6 |
| The Coven | 44% | 67% | 7.2 | 6.6 | 2.3 of 5.2 | 9.0 | 0.0 | +3.4 | +1.6 |
| The Firing Line | 14% | 86% | 6.6 | 7.0 | 3.6 of 5.4 | 16.4 | 0.0 | +3.0 | +1.7 |
| The Night Pack | 8% | 92% | 8.4 | 7.0 | 2.8 of 4.8 | 7.3 | 0.8 | +3.2 | +1.7 |
| The Shades | 7% | 93% | 7.1 | 6.4 | 2.8 of 4.9 | 5.8 | 3.1 | +2.9 | +1.5 |
| The Shield Wall | 31% | 85% | 7.4 | 6.6 | 2.5 of 4.8 | 15.1 | 0.0 | +3.6 | +1.6 |

- The highest and the lowest level in the squad after each fight: year 2 5.2 and 3.0, year 4 7.8 and 3.4, year 6 10.1 and 5.4, year 8 12.8 and 5.3.
- Hits from the side 34%, from behind 31%; that bonus is 19% of the damage. The ability is used the first time it could be 70% of the time.
- An era is about 41 to 53 minutes: four fights of about 6.7 minutes, and 49 cards. An estimate: the fights as above, 30 seconds to read the page after each, and from a quick 15 to a careful 30 seconds a choice.
- The strongest squad is the same as in the fight before 2% of the time.
