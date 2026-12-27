# The castle with 3D fights, measured

Written by `npm run castle3d -- --write`: 48 campaigns a line, fights played by a scripted player (quick).

| Who plays | Campaigns won | Missions won | Rescue | Kill count | Reinforcements | Gate | Warlord | Missed | Downs a fight |
|---|---|---|---|---|---|---|---|---|---|
| sensible | 52% | 89% | 94% | 82% | 90% | 69% | 52% | 0.0 | 1.3 |
| strongest | 56% | 92% | 97% | 88% | 93% | 56% | 56% | 0.0 | 1.0 |
| same | 27% | 94% | 97% | 90% | 94% | 42% | 30% | 2.0 | 0.9 |
| bare | 0% | 78% | 81% | 66% | 85% | 24% | 0% | 0.1 | 1.9 |
| field | 44% | 88% | 94% | 83% | 86% | 48% | 44% | 0.0 | 1.3 |
| idle | 0% | - | - | - | - | - | - | 5.7 | 0.0 |

## Along the campaign (sensible)

| Mission | Won | Your turns | Theirs | Enemies met | Your Health | Theirs | Level | Best fighter's share of kills | Downs two or more before their next turn |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 85% | 9.0 | 10.5 | 10.7 | 221 | 168 | 2.2 | 44% | 79% |
| 2 | 90% | 9.2 | 10.1 | 10.7 | 218 | 174 | 2.6 | 43% | 92% |
| 3 | 75% | 9.4 | 14.4 | 11.8 | 223 | 177 | 2.7 | 46% | 92% |
| 4 | 85% | 8.5 | 9.9 | 11.1 | 237 | 191 | 3.9 | 46% | 96% |
| 5 | 98% | 8.4 | 6.9 | 9.9 | 235 | 201 | 4.0 | 47% | 92% |
| 6 | 83% | 8.5 | 8.6 | 10.3 | 255 | 213 | 5.3 | 49% | 96% |
| 7 | 92% | 7.6 | 9.1 | 10.3 | 245 | 208 | 5.0 | 51% | 81% |
| 8 | 92% | 8.3 | 7.1 | 9.9 | 264 | 241 | 6.3 | 49% | 92% |
| 9 | 90% | 8.5 | 8.7 | 10.5 | 263 | 233 | 6.3 | 49% | 92% |
| 10 | 90% | 8.3 | 8.0 | 10.0 | 290 | 264 | 7.6 | 50% | 90% |
| 11 | 98% | 8.3 | 6.7 | 10.2 | 279 | 247 | 7.6 | 46% | 94% |
| The gate | 69% | 5.3 | 5.9 | 6.9 | 309 | 526 | 10.1 | 61% | 67% |
| The Warlord | 52% | 8.5 | 6.4 | 5.8 | 337 | 245 | 10.2 | 57% | 92% |

The last six fights: one fighter downs two or more before their next turn in 88%, three or more in 34%.
Somebody of level 4 is first in the squad in fight 1.8 on average.

## What each class uses

Uses in 10 turns. For the second ability, only turns of fighters who have it.

| Class | Basic | First ability | Second ability | Damage a turn | Kills a fight |
|---|---|---|---|---|---|
| Knight | Sword 4.8 | Cleave 6.0 | Stand Fast 4.3 | 288 | 1.9 |
| Paladin | Hammer 2.9 | Hammer of Justice 8.0 | Aegis 5.1 | 211 | 1.2 |
| Rogue | Knives 10.6 | Shadow Step 10.0 | Finish 0.8 | 316 | 2.1 |
| Hunter | Bow 5.2 | Piercing Shot 8.6 | Volley 3.7 | 487 | 2.6 |
| Mage | Bolt 3.7 | Flamestrike 4.7 | Chain 9.7 | 417 | 2.5 |
| Priest | Light 10.3 | Holy Nova 4.6 | Bless 7.8 | 211 | 1.6 |
