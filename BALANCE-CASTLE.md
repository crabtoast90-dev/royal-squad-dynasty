# Balance report: the castle and the campaign

Written by `npm run castle -- --write` on 2026-12-24 21:51 UTC from 48 seeded campaigns per player. Do not edit by hand. The players are scripts, and the fighting script is a simple one that attacks whatever it can; a person plans better, so these win rates are a floor.

## Who wins

| Player | Campaign won | Lost to the threat | Missions fought | Missions won | Fighters who saw a fight | Fights taken by the busiest four |
|---|---|---|---|---|---|---|
| Careful: sends the weakest four who should still win | 46% | 2% | 9.3 | 87% | 16.5 of 19.6 | 42% |
| Always the four strongest at home | 31% | 19% | 10.0 | 73% | 13.0 of 19.1 | 48% |
| Always the same four | 4% | 79% | 5.6 | 74% | 4.9 of 17.6 | 97% |
| Sends squads, never trains, forges or heals faster | 0% | 69% | 6.4 | 80% | 13.2 of 17.8 | 50% |
| Does nothing | 0% | 100% | 0.0 | - | 0.0 of 15.0 | 0% |

The careful player: 0.7 missions let go, threat 66 on the last day, the gate held 62%, the Warlord beaten 47%.

## Is the time between fights his?

- **Choices he makes against screens dealt to him:** 143 choices a campaign (9.3 squads sent, 73 drills, 14 pieces forged, 19 handed out, 23 honours, 3.0 improvements) against 23 screens put in front of him (each fight and the page after it). The auto-battler's era was 32 against 215.
- **The clock stops 108 times a campaign**, and at 79% of them there is something to decide. The other 21% are news only (somebody healed, a squad home).
- **Waiting with nothing worth doing:** 77% of campaign days pass with every place full and no mission open. They pass at 0.42 s a day (0.13 s at double speed): about 3.8 minutes in a campaign of 61. The longest run without a stop averages 30 days, 13 s.
- **Length:** about 61 minutes, 38 of them fighting. Worked out from 28 s a fight turn, 6 s a choice and 2 s a stop, not timed with a person.
- **Two squads out at once:** 8% of days.

## Is sending the four strongest the answer?

Campaigns were stopped at 75 moments when a squad was sent and played to the last day both ways. The four strongest at home were clearly better 23% of the time, clearly worse 37%, and made no clear difference the rest (the careful pick was already those four 32% of the time). In the auto-battler the strongest were best 52% of the time.

## Does backing up and waiting lose?

The same squads on the same missions, five ways to play. Share won, turns taken.

| | Pushes forward | Pushes, planning ahead | Waits four turns, then pushes | Never leaves its side | Runs in without thinking |
|---|---|---|---|---|---|
| Rescue | 93%, 7.7 (1.9 saved) | 89%, 7.3 (1.9 saved) | 68%, 9.5 (1.0 saved) | 3%, 16.0 (0.4 saved) | 1%, 7.9 (0.0 saved) |
| Kill count | 92%, 5.6 | 94%, 5.5 | 73%, 7.1 | 54%, 7.4 | 74%, 5.9 |
| Reinforcements | 75%, 8.1 | 89%, 7.4 | 66%, 10.8 | 9%, 23.2 | 0%, 10.3 |

## The careful player's missions

- Rescue: won 94%
- Kill count: won 90%
- Reinforcements: won 77%
- 1.6 of four go down in a mission on average. Levels at the end: best 13.5, eighth 10.3, fifteenth 5.9.
