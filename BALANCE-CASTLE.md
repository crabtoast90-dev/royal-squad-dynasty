# Balance report: the castle and the campaign

Written by `npm run castle -- --write` on 2026-12-24 22:57 UTC from 48 seeded campaigns per player. Do not edit by hand. The players are scripts, and the fighting script is a simple one that attacks whatever it can; a person plans better, so these win rates are a floor.

## Who wins

| Player | Campaign won | Lost to the threat | Missions fought | Missions won | Fighters who saw a fight | Fights taken by the busiest four |
|---|---|---|---|---|---|---|
| Careful: sends the weakest four who should still win | 44% | 15% | 10.4 | 80% | 14.6 of 19.5 | 48% |
| Always the four strongest at home | 38% | 6% | 11.0 | 73% | 11.9 of 19.6 | 53% |
| Always the same four | 10% | 58% | 7.5 | 72% | 5.7 of 18.6 | 96% |
| Sends squads, never trains, forges or heals faster | 0% | 83% | 6.9 | 67% | 10.3 of 17.3 | 60% |
| Does nothing | 0% | 100% | 0.0 | - | 0.0 of 15.0 | 0% |

The careful player: 0.6 missions let go, threat 71 on the last day, the gate held 71%, the Warlord beaten 51%.

## Is the time between fights his?

- **Choices he makes against screens dealt to him:** 142 choices a campaign (10.4 squads sent, 64 drills, 18 pieces forged, 23 handed out, 23 honours, 3.0 improvements) against 24 screens put in front of him (each fight and the page after it). The auto-battler's era was 32 against 215.
- **The clock stops 107 times a campaign**, and at 78% of them there is something to decide. The other 22% are news only (somebody healed, a squad home).
- **Waiting with nothing worth doing:** 68% of campaign days pass with every place full and no mission open. They pass at 0.42 s a day (0.13 s at double speed): about 3.4 minutes in a campaign of 65. The longest run without a stop averages 28 days, 12 s.
- **Length:** about 65 minutes, 42 of them fighting. Worked out from 28 s a fight turn, 6 s a choice and 2 s a stop, not timed with a person.
- **Two squads out at once:** 6% of days.

## Is sending the four strongest the answer?

Campaigns were stopped at 81 moments when a squad was sent and played to the last day both ways. The four strongest at home were clearly better 22% of the time, clearly worse 20%, and made no clear difference the rest (the careful pick was already those four 54% of the time). In the auto-battler the strongest were best 52% of the time.

## Does backing up and waiting lose?

The same squads on the same missions, five ways to play. Share won, turns taken.

| | Pushes forward | Pushes, planning ahead | Waits four turns, then pushes | Never leaves its side | Runs in without thinking |
|---|---|---|---|---|---|
| Rescue | 89%, 7.8 (1.9 saved) | 89%, 7.2 (1.9 saved) | 66%, 8.9 (1.1 saved) | 7%, 14.5 (0.4 saved) | 2%, 7.8 (0.0 saved) |
| Kill count | 79%, 6.3 | 82%, 6.2 | 43%, 7.2 | 30%, 7.7 | 69%, 6.6 |
| Reinforcements | 80%, 8.1 | 73%, 7.1 | 56%, 10.6 | 9%, 19.8 | 1%, 10.1 |

## The careful player's missions

- Rescue: won 86%
- Kill count: won 76%
- Reinforcements: won 78%
- 1.3 of four go down in a mission on average. Levels at the end: best 13.2, eighth 10.4, fifteenth 5.9.
