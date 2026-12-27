# The castle with 3D fights, measured

Written by `npm run castle3d -- --write`: 48 campaigns a line, fights played by a scripted player (quick).

| Who plays | Campaigns won | Missions won | Rescue | Kill count | Reinforcements | Gate | Warlord | Missed | Downs a fight |
|---|---|---|---|---|---|---|---|---|---|
| sensible | 54% | 90% | 93% | 83% | 93% | 58% | 54% | 0.0 | 1.3 |
| strongest | 56% | 94% | 98% | 90% | 94% | 50% | 56% | 0.0 | 1.0 |
| same | 29% | 94% | 97% | 90% | 94% | 42% | 33% | 2.0 | 0.9 |
| bare | 2% | 79% | 83% | 72% | 83% | 33% | 2% | 0.0 | 1.9 |
| field | 63% | 89% | 94% | 83% | 89% | 58% | 63% | 0.0 | 1.2 |
| idle | 0% | - | - | - | - | - | - | 5.7 | 0.0 |

## Along the campaign (sensible)

| Mission | Won | Your turns | Theirs | Enemies met | Your Health | Theirs | Level | Best fighter's share of kills | Downs two or more before their next turn |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 85% | 9.0 | 10.5 | 10.7 | 221 | 168 | 2.2 | 44% | 79% |
| 2 | 90% | 9.2 | 9.9 | 10.6 | 218 | 174 | 2.6 | 42% | 92% |
| 3 | 79% | 9.4 | 13.8 | 11.8 | 224 | 177 | 2.7 | 47% | 92% |
| 4 | 85% | 8.5 | 10.1 | 11.3 | 239 | 191 | 3.9 | 46% | 94% |
| 5 | 98% | 8.3 | 7.2 | 9.8 | 235 | 201 | 4.1 | 48% | 92% |
| 6 | 92% | 8.6 | 7.1 | 10.0 | 256 | 213 | 5.3 | 47% | 96% |
| 7 | 90% | 7.6 | 9.1 | 10.1 | 247 | 208 | 5.0 | 50% | 85% |
| 8 | 92% | 8.3 | 6.9 | 9.7 | 260 | 240 | 6.4 | 49% | 92% |
| 9 | 90% | 8.6 | 8.7 | 10.5 | 268 | 234 | 6.4 | 49% | 88% |
| 10 | 94% | 8.5 | 7.2 | 10.1 | 284 | 264 | 7.7 | 49% | 96% |
| 11 | 94% | 8.1 | 7.2 | 10.3 | 279 | 247 | 7.6 | 50% | 94% |
| The gate | 58% | 5.6 | 7.3 | 7.2 | 317 | 518 | 10.0 | 62% | 71% |
| The Warlord | 54% | 8.5 | 6.1 | 5.6 | 325 | 248 | 10.1 | 54% | 96% |

The last six fights: one fighter downs two or more before their next turn in 89%, three or more in 37%.
Somebody of level 4 is first in the squad in fight 1.8 on average.

## What each class uses

Uses in 10 turns. For the second ability, only turns of fighters who have it.

| Class | Basic | First ability | Second ability | Damage a turn | Kills a fight |
|---|---|---|---|---|---|
| Knight | Sword 4.6 | Cleave 6.1 | Stand Fast 4.2 | 283 | 1.9 |
| Paladin | Hammer 2.8 | Hammer of Justice 7.8 | Aegis 5.4 | 208 | 1.2 |
| Rogue | Knives 10.1 | Shadow Step 9.8 | Finish 2.6 | 333 | 2.2 |
| Hunter | Bow 5.1 | Piercing Shot 8.5 | Volley 3.7 | 477 | 2.7 |
| Mage | Bolt 4.0 | Flamestrike 4.6 | Chain 9.5 | 412 | 2.4 |
| Priest | Light 10.7 | Holy Nova 4.5 | Bless 7.9 | 217 | 1.6 |
