# The castle with 3D fights, measured

Written by `npm run castle3d -- --write`: 48 campaigns a line, fights played by a scripted player (quick).

| Who plays | Campaigns won | Missions won | Rescue | Kill count | Reinforcements | Gate | Warlord | Missed | Downs a fight |
|---|---|---|---|---|---|---|---|---|---|
| sensible | 44% | 89% | 98% | 78% | 89% | 63% | 44% | 0.0 | 1.3 |
| strongest | 63% | 94% | 97% | 90% | 94% | 63% | 63% | 0.0 | 0.9 |
| same | 17% | 90% | 94% | 89% | 88% | 56% | 21% | 2.2 | 1.0 |
| bare | 4% | 81% | 91% | 70% | 83% | 31% | 4% | 0.0 | 1.7 |
| field | 50% | 90% | 98% | 79% | 92% | 65% | 50% | 0.0 | 1.2 |
| idle | 0% | - | - | - | - | - | - | 5.7 | 0.0 |

## Along the campaign (sensible)

| Mission | Won | Your turns | Theirs | Enemies met | Your Health | Theirs | Level | Best fighter's share of kills | Downs two or more before their next turn |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 83% | 7.7 | 9.6 | 9.9 | 224 | 169 | 2.4 | 48% | 88% |
| 2 | 85% | 7.9 | 9.5 | 9.9 | 220 | 171 | 2.8 | 50% | 94% |
| 3 | 79% | 7.7 | 9.8 | 9.9 | 227 | 187 | 2.9 | 47% | 92% |
| 4 | 90% | 7.4 | 7.6 | 10.1 | 237 | 191 | 4.1 | 45% | 88% |
| 5 | 90% | 7.1 | 6.5 | 9.1 | 238 | 201 | 4.1 | 46% | 90% |
| 6 | 96% | 6.5 | 4.8 | 8.3 | 253 | 217 | 5.5 | 50% | 90% |
| 7 | 88% | 6.7 | 6.0 | 9.2 | 251 | 210 | 5.1 | 47% | 94% |
| 8 | 88% | 6.5 | 5.2 | 8.4 | 270 | 239 | 6.5 | 48% | 83% |
| 9 | 92% | 7.1 | 6.5 | 9.2 | 262 | 238 | 6.5 | 51% | 94% |
| 10 | 92% | 7.3 | 6.2 | 9.0 | 291 | 266 | 7.7 | 49% | 90% |
| 11 | 94% | 7.6 | 7.5 | 9.9 | 278 | 249 | 7.6 | 49% | 90% |
| The gate | 63% | 5.7 | 7.0 | 7.3 | 333 | 530 | 10.0 | 61% | 75% |
| The Warlord | 44% | 8.1 | 5.6 | 5.6 | 317 | 249 | 10.1 | 55% | 94% |

The last six fights: one fighter downs two or more before their next turn in 88%, three or more in 37%.
Somebody of level 4 is first in the squad in fight 1.7 on average.

## What each class uses

Uses in 10 turns. For the second ability, only turns of fighters who have it.

| Class | Basic | First ability | Second ability | Damage a turn | Kills a fight |
|---|---|---|---|---|---|
| Knight | Sword 5.3 | Cleave 5.0 | Stand Fast 4.1 | 315 | 1.7 |
| Paladin | Hammer 3.0 | Hammer of Justice 7.4 | Aegis 5.3 | 209 | 1.0 |
| Rogue | Knives 9.5 | Shadow Step 9.3 | Finish 2.9 | 347 | 2.0 |
| Hunter | Bow 4.5 | Piercing Shot 8.6 | Volley 4.5 | 541 | 2.5 |
| Mage | Bolt 3.4 | Flamestrike 5.0 | Chain 10.8 | 466 | 2.1 |
| Priest | Light 11.8 | Holy Nova 3.6 | Bless 7.4 | 223 | 1.6 |
