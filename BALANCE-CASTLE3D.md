# The castle with 3D fights, measured

Written by `npm run castle3d -- --write`: 48 campaigns a line, fights played by a scripted player (quick).

| Who plays | Campaigns won | Missions won | Rescue | Kill count | Reinforcements | Gate | Warlord | Missed | Downs a fight |
|---|---|---|---|---|---|---|---|---|---|
| sensible | 60% | 93% | 98% | 91% | 89% | 60% | 60% | 0.0 | 1.1 |
| strongest | 73% | 94% | 97% | 91% | 94% | 75% | 73% | 0.0 | 0.8 |
| same | 27% | 94% | 98% | 88% | 96% | 50% | 31% | 2.0 | 0.8 |
| bare | 6% | 87% | 90% | 80% | 90% | 52% | 6% | 0.0 | 1.5 |
| field | 58% | 91% | 95% | 88% | 89% | 56% | 58% | 0.0 | 1.1 |
| idle | 0% | - | - | - | - | - | - | 5.7 | 0.0 |

## Along the campaign (sensible)

| Mission | Won | Your turns | Theirs | Enemies met | Your Health | Theirs | Level | Best fighter's share of kills | Downs two or more before their next turn |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 90% | 9.0 | 10.3 | 10.8 | 221 | 167 | 2.2 | 45% | 85% |
| 2 | 85% | 9.1 | 10.2 | 10.8 | 219 | 174 | 2.6 | 44% | 96% |
| 3 | 79% | 9.0 | 13.1 | 11.8 | 225 | 177 | 2.7 | 46% | 92% |
| 4 | 94% | 8.5 | 8.9 | 11.1 | 231 | 193 | 3.9 | 44% | 90% |
| 5 | 98% | 8.1 | 6.1 | 9.5 | 238 | 202 | 4.1 | 48% | 96% |
| 6 | 96% | 8.5 | 6.1 | 9.8 | 256 | 212 | 5.3 | 45% | 96% |
| 7 | 96% | 8.3 | 7.6 | 10.3 | 250 | 207 | 5.1 | 50% | 96% |
| 8 | 98% | 8.2 | 5.5 | 9.6 | 258 | 240 | 6.4 | 48% | 92% |
| 9 | 96% | 8.6 | 9.0 | 10.6 | 268 | 234 | 6.4 | 50% | 94% |
| 10 | 94% | 8.2 | 6.5 | 9.8 | 281 | 263 | 7.7 | 46% | 94% |
| 11 | 96% | 8.4 | 6.7 | 10.2 | 283 | 248 | 7.6 | 47% | 96% |
| The gate | 60% | 5.7 | 7.1 | 7.4 | 312 | 499 | 10.1 | 58% | 71% |
| The Warlord | 60% | 8.1 | 5.5 | 5.7 | 320 | 241 | 10.2 | 58% | 96% |

The last six fights: one fighter downs two or more before their next turn in 90%, three or more in 41%.
Somebody of level 4 is first in the squad in fight 1.9 on average.

## What each class uses

Uses in 10 turns. For the second ability, only turns of fighters who have it.

| Class | Basic | First ability | Second ability | Damage a turn | Kills a fight |
|---|---|---|---|---|---|
| Knight | Sword 4.9 | Cleave 5.5 | Stand Fast 4.1 | 299 | 1.9 |
| Paladin | Hammer 2.9 | Hammer of Justice 7.5 | Aegis 5.7 | 197 | 1.2 |
| Rogue | Knives 9.6 | Shadow Step 9.5 | Finish 2.9 | 330 | 2.2 |
| Hunter | Bow 5.0 | Piercing Shot 8.4 | Volley 3.8 | 487 | 2.6 |
| Mage | Bolt 4.0 | Flamestrike 4.8 | Chain 9.9 | 431 | 2.5 |
| Priest | Light 13.6 | Holy Nova 3.8 | Bless 7.7 | 219 | 1.7 |
