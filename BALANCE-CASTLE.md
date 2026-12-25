# Balance report: the castle and the campaign

Written by `npm run castle -- --write` on 2026-12-25 01:11 UTC from 40 seeded campaigns per player. Do not edit by hand. The players are scripts, and the fighting script is a simple one that attacks whatever it can; a person plans better, so these win rates are a floor.

## Who wins

| Player | Campaign won | Lost to the threat | Missions fought | Missions won | Fighters who saw a fight | Fights taken by the busiest four |
|---|---|---|---|---|---|---|
| Careful: sends the weakest four who should still win | 53% | 0% | 11.0 | 91% | 18.5 of 19.9 | 36% |
| Always the four strongest at home | 88% | 0% | 11.0 | 95% | 12.2 of 19.9 | 54% |
| Always the same four | 45% | 18% | 9.0 | 91% | 7.5 of 19.6 | 92% |
| Sends squads, never trains, forges or heals faster | 0% | 0% | 10.9 | 83% | 17.6 of 19.8 | 41% |
| Does nothing | 0% | 100% | 0.0 | - | 0.0 of 15.0 | 0% |

The careful player: 0.0 missions let go, threat 48 on the last day, the gate held 70%, the Warlord beaten 53%.

## Is the time between fights his?

- **Choices he makes against screens dealt to him:** 139 choices a campaign (11.0 squads sent, 54 drills, 19 pieces forged, 25 handed out, 26 honours, 3.0 improvements) against 26 screens put in front of him (each fight and the page after it). The auto-battler's era was 32 against 215.
- **The clock stops 111 times a campaign**, and at 76% of them there is something to decide. The other 24% are news only (somebody healed, a squad home).
- **Waiting with nothing worth doing:** 79% of campaign days pass with every place full and no mission open. They pass at 0.42 s a day (0.13 s at double speed): about 4.0 minutes in a campaign of 55. The longest run without a stop averages 30 days, 12 s.
- **Length:** about 55 minutes, 32 of them fighting. Worked out from 28 s a fight turn, 6 s a choice and 2 s a stop, not timed with a person.
- **Two squads out at once:** 7% of days.

## Is sending the four strongest the answer?

Campaigns were stopped at 88 moments when a squad was sent and played to the last day both ways. The four strongest at home were clearly better 36% of the time, clearly worse 45%, and made no clear difference the rest (the careful pick was already those four 9% of the time). In the auto-battler the strongest were best 52% of the time.

## Does backing up and waiting lose?

The same squads on the same missions, five ways to play. Share won, turns taken, and the experience the squad came away with when it won.

| | Pushes forward | Pushes, planning ahead | Waits four turns, then pushes | Never leaves its side | Runs in without thinking |
|---|---|---|---|---|---|
| Rescue | 91%, 6.2, 767 exp (1.9 saved) | 92%, 6.1, 766 exp (1.9 saved) | 76%, 8.0, 729 exp (1.3 saved) | 3%, 10.3, 834 exp (0.2 saved) | 23%, 7.4, 717 exp (0.3 saved) |
| Kill count | 92%, 3.5, 412 exp | 91%, 3.6, 419 exp | 89%, 4.6, 389 exp | 75%, 4.8, 360 exp | 71%, 3.6, 348 exp |
| Reinforcements | 92%, 6.3, 747 exp | 92%, 6.5, 710 exp | 72%, 9.5, 674 exp | 6%, 22.4, 621 exp | 13%, 11.7, 678 exp |

## Is the enemy bigger than you?

An ordinary enemy's Health against your fighters' (the huge ones and captains left out), and what one blow does each way, by mission.

| Mission | Your Health | Theirs | You hit for | They hit for | Level |
|---|---|---|---|---|---|
| 1 | 207 | 203 | 71 | 48 | 1.6 |
| 2 | 223 | 213 | 82 | 62 | 2.6 |
| 3 | 215 | 227 | 81 | 62 | 2.5 |
| 4 | 234 | 247 | 87 | 75 | 3.8 |
| 5 | 229 | 236 | 86 | 69 | 3.5 |
| 6 | 250 | 246 | 94 | 81 | 4.8 |
| 7 | 231 | 251 | 90 | 79 | 4.5 |
| 8 | 254 | 253 | 100 | 87 | 6.2 |
| 9 | 261 | 258 | 95 | 87 | 5.9 |
| 10 | 285 | 287 | 107 | 103 | 7.5 |
| 11 | 262 | 285 | 100 | 93 | 6.8 |
| The gate | 332 | 349 | 122 | 113 | 10.0 |
| The Warlord's | 340 | 270 | 128 | 127 | 10.2 |

The smith learns 10.0 of the 12 new patterns in a campaign, and 25 pieces are in somebody's hands at the end.

## The careful player's missions

- Rescue: won 93%
- Kill count: won 90%
- Reinforcements: won 91%
- 1.5 of four go down in a mission on average. Levels at the end: best 13.1, eighth 10.2, fifteenth 6.2.
