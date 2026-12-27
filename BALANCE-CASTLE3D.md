# The castle with 3D fights, measured

Written by `npm run castle3d -- --write`: 48 campaigns a line, fights played by a scripted player (quick).

| Who plays | Campaigns won | Missions won | Rescue | Kill count | Reinforcements | Gate | Warlord | Missed | Downs a fight |
|---|---|---|---|---|---|---|---|---|---|
| sensible | 33% | 87% | 91% | 77% | 93% | 48% | 33% | 0.0 | 1.5 |
| strongest | 54% | 95% | 97% | 91% | 97% | 67% | 54% | 0.0 | 0.9 |
| same | 35% | 95% | 96% | 93% | 96% | 52% | 39% | 1.7 | 0.8 |
| bare | 2% | 80% | 81% | 70% | 89% | 21% | 2% | 0.0 | 1.9 |
| field | 52% | 87% | 90% | 78% | 93% | 63% | 52% | 0.0 | 1.4 |
| idle | 0% | - | - | - | - | - | - | 5.7 | 0.0 |

## Along the campaign (sensible)

| Mission | Won | Your turns | Theirs | Enemies met | Your Health | Theirs | Level | Best fighter's share of kills | Downs two or more before their next turn |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 90% | 9.3 | 10.6 | 10.7 | 219 | 167 | 2.1 | 46% | 81% |
| 2 | 85% | 9.5 | 10.0 | 10.7 | 216 | 176 | 2.5 | 46% | 92% |
| 3 | 83% | 8.9 | 11.7 | 11.3 | 216 | 176 | 2.6 | 47% | 96% |
| 4 | 83% | 8.7 | 11.2 | 11.5 | 240 | 192 | 3.8 | 44% | 96% |
| 5 | 90% | 8.3 | 7.0 | 9.6 | 226 | 200 | 3.8 | 48% | 92% |
| 6 | 88% | 8.6 | 7.4 | 10.0 | 250 | 212 | 5.1 | 48% | 92% |
| 7 | 88% | 8.4 | 9.2 | 10.7 | 243 | 209 | 4.6 | 49% | 98% |
| 8 | 88% | 8.4 | 8.1 | 10.0 | 260 | 239 | 6.1 | 47% | 85% |
| 9 | 83% | 8.8 | 9.0 | 10.7 | 248 | 232 | 6.2 | 51% | 83% |
| 10 | 88% | 8.5 | 8.1 | 10.3 | 282 | 264 | 7.5 | 44% | 96% |
| 11 | 94% | 8.7 | 7.8 | 10.6 | 273 | 245 | 7.4 | 52% | 98% |
| The gate | 48% | 5.5 | 7.3 | 7.3 | 306 | 491 | 10.2 | 58% | 67% |
| The Warlord | 33% | 7.3 | 5.3 | 5.7 | 324 | 257 | 10.3 | 59% | 96% |

The last six fights: one fighter downs two or more before their next turn in 88%, three or more in 34%.
Somebody of level 4 is first in the squad in fight 1.9 on average.

## What each class uses

Uses in 10 turns. For the second ability, only turns of fighters who have it.

| Class | Basic | First ability | Second ability | Damage a turn | Kills a fight |
|---|---|---|---|---|---|
| Knight | Sword 5.1 | Cleave 5.4 | Stand Fast 4.2 | 273 | 1.9 |
| Paladin | Hammer 0.8 | Hammer of Justice 12.0 | Aegis 3.8 | 239 | 1.4 |
| Rogue | Knives 10.2 | Shadow Step 9.7 | Finish 0.8 | 292 | 2.2 |
| Hunter | Bow 5.8 | Piercing Shot 8.3 | Volley 3.9 | 481 | 2.5 |
| Mage | Bolt 4.1 | Flamestrike 5.2 | Chain 9.5 | 409 | 2.3 |
| Priest | Light 11.6 | Holy Nova 4.3 | Bless 7.3 | 204 | 1.6 |
