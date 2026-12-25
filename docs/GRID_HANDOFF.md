# The grid fight: handoff

Read this and the kickoff below after any memory compression, then carry on. Started 2026-12-24 07:12 UTC; 8 hours end 15:12 UTC. Branch `claude/zen-gates-b9u9yy`, merged to main when the check passes.

## Where it stands
- [x] Step one: the grid fight (`grid.html`), live and checked on the live link
- [x] Step two: one era with grid fights (`grid-era.html`)
- [x] Fresh player, and the pass on their notes
- [x] Report, and Brian's scores: fight 3.3, era 3.6, look 3.7
- [x] His notes 1 to 4: counterattacks, weaker abilities, the menu with spacebar, who is who when choosing
- [x] His notes 5 and 6, as he ruled on them: missions on large maps, a fight every second year, experience, striking twice
- [x] His scores on that version: mission 4.1, era 4.0, look 4.2

## Next
See the newest line at the bottom of this section.
- Wrapped up for now (Brian, 2026-12-24). He is taking a report to the design room; build nothing more until he returns with a direction. Where his later notes and the kickoff differ, his later notes win (counterattacks, larger maps, experience, more than four fighters).
- Later, if he still wants it: a rare second ability for one person (the end of `docs/GRID_NEXT.md`).

## The kickoff, word for word
First, tell me which model you are running on.
WHY THIS EXISTS I'm Brian. I make design and taste calls; you make every technical call and say what you decided. Report in plain language, no code. I paused the Royal Squad auto-battler with this verdict: "I don't think on-rails out of combat flow is quite working, I think it's a fundamental mismatch with auto battler combat." Both halves were hands-off: the game drove the year and the game drove the fight.
This build changes the fight, not the year. It keeps the flow between fights and replaces the auto-battle with a grid fight I control, in the classic Fire Emblem style. If I am the one fighting, the year between fights may be fine as a rest on rails. That is the question.
It comes in two steps, each scored: the grid fight alone, then one eight-year era with grid fights in it.
READ FIRST In this repository: CLAUDE.md, docs/Royal_Squad_Where_It_Landed.md (all of it), DESIGN.md, DECISIONS.md (the sections on the fight screen, the classes and the enemy types), BALANCE.md, and how the sprites in public/sprites/ are used. In KellyNToast1: RULES.md, recipes/heroes-2d-sprites.md, recipes/battle-screen.md, recipes/money.md, recipes/session-prompts.md, prototypes/BOARD.md and prototypes/2026-12-23-royal-squad-grid/README.md, which has my direction and earlier rulings.
DO NOT TOUCH THE LIVE GAME The auto-battler at the repository's main page stays exactly as it is and stays playable. Build the grid fight and the grid era as new pages beside it.
STEP ONE: THE GRID FIGHT, ALONE

* One screen, a square grid of roughly 10 by 8 to 12 by 9, with no scrolling and no fog. Four of my fighters against an enemy squad of five or six.
* Classic turns: I move all my fighters, then the enemy moves all theirs. On its turn a fighter moves, then does one thing.
* Each fighter has exactly two things it can do: a basic attack, and one ability with a moderate cooldown (about three turns). Nothing else. No reactions, no items, no second ability.
* The six classes we already have: Knight, Paladin, Rogue, Hunter, Mage, Priest. Take each class's ability from its existing action library, choosing the one that is most that class. Abilities should be things I want to use every time they are ready, that get bigger with the fighter's stats, and that I can understand in one line. Tell me the six you chose.
* Position should matter through simple things: reach, who is in front, and hitting from the side or behind for more. Keep the ground simple: a few blocked squares to shape the board and nothing else. No hazards, no pushing or pulling fighters around, no height.
* Reuse the pixel sprites in public/sprites/, blue for mine and red for theirs. Attacks play out on the board, one blow at a time, with the hit, the number and the sound, as the old fight did. No cut to a separate battle scene.
* I can see where every enemy could reach and hit next turn with one button.
* Reuse the enemy types that have a readable answer. Enemies should act in ways I can follow: no cheating, no wandering. Tell me in one paragraph how they decide.
* A downed fighter is out of the fight, not dead.
* Three boards with different enemy squads. A fight should take 6 to 10 minutes.
* Works with mouse and with touch.

Deploy step one, tell me the link, and carry on. I may play while you build step two.
STEP TWO: ONE ERA WITH GRID FIGHTS

* One eight-year era, with a boss in the eighth year, using the same flow between fights that the live game has: the cards, the growth, the children, training, gold and the shop.
* Each year's fight is a grid fight from step one, with my real fighters: their stats, classes and equipment.
* Anything from the old fight that does not carry over simply (reactions, signatures and bonds built for the auto-battle) is switched off and listed for me. Do not reinvent it. A signature that only changes a stat still applies.
* I choose four fighters and where they start.
* Losing a fight never ends the run.
* The era should take about 60 to 90 minutes. Tell me what you measured.

WARNING SIGNS TO MEASURE AND REPORT These do not show the fight is fun. They show where it may be hollow.

* Does a scripted player who always attacks the nearest enemy do about as well as one who plans? If so, position does not matter yet.
* How often is hitting from the side or behind used by the better player, and how much does it add?
* How often is the ability the right thing to press the moment it is ready? If always, it is not a choice; that is acceptable for now, but tell me.
* How long does a fight take, in minutes and in turns? If position does not matter, change the boards and numbers and tell me what you changed.

NOT IN SCOPE More than one era. Reactions, a second ability, items in the fight, hazards, height, fog, permanent death, new classes, new art beyond what a missing animation needs. Put ideas in IDEAS under a "Grid" heading.
MONEY The sprites exist, so this should cost nothing. If an animation the grid needs is missing (a walk, say), you may make it by the sprite recipe: fal only, through the key that is attached automatically (you cannot see it; do not look for it), budget $5 total, no single call over $1, every paid call logged in COSTS.md. Never buy, subscribe or sign up for anything. Nothing from the internet.
RULES The six Always rules in KellyNToast1's RULES.md apply. Work on your own branch. Pages open in under 5 seconds on a laptop with no freeze. Any place I enter a score must take one decimal. Memory compression is not a reason to stop: keep a handoff current in the repository, re-read it and this kickoff after any compression, and carry on. Say plainly what you could not check, and ask me to open the page before you call a step done.
DONE WHEN

* Step one is live on a link that works on my laptop and phone: three boards, all six classes seen.
* Step two is live: one era can be played start to finish with grid fights.
* Your automatic check has played fights and a whole era with real clicks, and you have opened its screenshots.
* A fresh reviewer that did not build it has played a fight and said what it was deciding each turn and what it found confusing. You have done one more pass on its notes.
* The warning-sign numbers are in your report.

REPORT The links first. Then: the six abilities; how the enemies decide; the warning-sign numbers; what was switched off in step two; how long a fight and the era take; what the fresh reviewer said; what you could not check; your own read. Give the model you ran on. Then ask me for:

* a fun score for the grid fight alone, 1 to 5 with one decimal (4 = good enough to ship on Steam);
* a fun score for the era with grid fights;
* whether the year between fights felt right now that the fight is mine;
* whether where I put my fighters mattered;
* whether four fighters is the right number;
* a look score for the fight on the board. After my answers, update prototypes/2026-12-23-royal-squad-grid/README.md and the "Royal Squad with grid tactics" row of prototypes/BOARD.md in KellyNToast1 with my scores, the date in Los Angeles time and my words quoted exactly, add your REPORT.md to that folder, and merge. End with "Anything annoy you this session?", write the LOG.md row and run the time log last.

Finish within 8 hours. If you're running short, finish step one properly before starting step two, and tell me. You have my approval for everything inside this task and these repositories, so don't stop to ask. The exceptions are spending beyond the budget, deleting my files, messaging anyone or making anything public beyond this repo's usual page. If you hit one of those, skip it, finish the rest and tell me at the end. If you find unrelated problems, list them at the end. Don't fix them.
