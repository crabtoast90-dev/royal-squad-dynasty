# The castle and the campaign: handoff

Read this and the kickoff below after any memory compression, then carry on. Started 2026-12-24 20:54 UTC; 8 hours end 2026-12-25 04:54 UTC. Branch `claude/great-planck-fouxok`, merged to main when the check passes (his kickoff asks for each step to be deployed). Page: https://crabtoast90-dev.github.io/royal-squad-dynasty/castle.html

## Where it stands
- [x] Deployed the first time (steps 1 to 3 in one, with paintings and room sounds)
- [x] Tuning, `BALANCE-CASTLE.md` (`npm run castle -- --write`), docs
- [x] Fresh reviewer (fun 3.2, look 4.4 before the fixes; what they found is in DECISIONS.md), one more pass, deploy
- [x] Brian's scores: fun 4.4, look 3.7 (2026-12-24, after three missions). His notes and what was done with them: `DECISIONS.md`, the castle's last part; records in KellyNToast1
- [x] Kelly's playtest: fun 4.5, look 3.0 (2026-12-25). Notes and what was done: end of `DECISIONS.md`. The words of the tips are in `src/castle/lessons.js`
- [ ] Brian has not played the version with his fixes or Kelly's, nor past the third mission

## The design in short (all my calls)
- Two years, 730 days. The Warlord comes on the last day; the final battle is two fights with two different squads (the gate, then the Warlord). Losing the gate makes the Warlord stronger.
- Time stands still until Play. It stops by itself on every event, and you are back in a paused castle. Pressing Play inside a facility goes home and runs.
- Eleven missions, mostly in pairs a few weeks apart, so one squad cannot take them all. Each shows the days left to set out.
- Threat 0 to 100: creeps up daily, jumps when a mission lapses or is lost, drops when one is won. 100 loses the run. It also sets how strong the Warlord is.
- Facilities: War Table (missions), Barracks (training), Blacksmith (forging, patterns learned from beaten enemies; a piece given stays for good), Infirmary (beds), Great Hall (families, honours, calendar). Each can be improved once for gold and time.
- Rules in `src/castle/sim.js`, every number in `data.js`, maps in `missions.js`, scripted players in `bots.js`, screens in `view.js` and `main.js`. `npm run castle` measures, `npm run check:castle` plays it by hand.

## The kickoff, word for word (with his two changes of the same evening)

# Kickoff 21: Royal Squad, the castle and the campaign

Before pasting:
1. Open https://claude.ai/code?repositories=crabtoast90-dev/royal-squad-dynasty,crabtoast90-dev/KellyNToast1&environment=practice
2. Check both repositories are listed, the environment is practice, and the model is Opus 5.6 on Medium effort.
3. Paste everything below the line.

---

First, tell me which model you are running on.

WHY THIS EXISTS
I'm Brian. I make design and taste calls; you make every technical call and say what you decided. Report in plain language, no code. Royal Squad's year between fights has never worked. I paused the auto-battler because the game dealt me cards on rails: about 215 screens the game chose against 32 squad setups I chose. With grid fights the era scored 3.6, and I said "time between fights outside of combat needs to be longer".

This build tries the genre's staple answer, which we have not tried: a base you manage on a calendar, with missions you choose to send squads on. It is the XCOM model. My pitch in one line: Medieval XCOM over generations.

It should answer: when I run a castle and decide who goes where and when, is the time between fights finally mine, and is it fun?

READ FIRST
In this repository: CLAUDE.md, docs/Royal_Squad_Where_It_Landed.md, docs/GRID_NEXT.md, DESIGN.md, and the code and decisions for the grid fight (grid.html) and the grid era (grid-era.html).
In KellyNToast1: RULES.md, prototypes/2026-12-24-royal-squad-castle/README.md (my direction for this build), prototypes/2026-12-23-royal-squad-grid/REPORT.md (my notes on the grid fight), recipes/painted-backdrops.md if it exists or the backdrop lines in recipes/README.md, recipes/portraits-from-genes.md, recipes/battle-screen.md, recipes/sound-and-music.md, recipes/money.md, recipes/session-prompts.md.

DO NOT TOUCH WHAT EXISTS
The auto-battler, grid.html and grid-era.html stay as they are. Build this as a new page.

WHAT TO BUILD

The castle
- The home screen is my castle or royal capital seen whole, in 2D, with its facilities laid out so I can see all of them at once, as in XCOM's base view.
- I click a facility, or pick it from a menu, and the view moves into that place: its own scene and its own functions. One click takes me back out.
- Facilities (Claude's call on the list; keep each to one clear job):
  - The War Table: scouting reports and missions. Where I choose who goes.
  - The Barracks: my roster. Where I assign fighters to train, which takes time.
  - The Blacksmith: equipment, forged for gold, which takes time.
  - The Infirmary: the wounded recover here, which takes time.
  - The Great Hall: the families, ages, relationships and the calendar.
- At a glance from the home screen I can see what each facility is doing and when it will finish.

The roster
- I start with 15 fighters and can hold up to 20. Use the game's existing people: classes, stats, ages, families, portraits, equipment.
- Who to care about should be readable without clicking each one: age, class, rating and relationships, as I asked for in the grid era.

The calendar, as in XCOM
- Time is paused by default. Most of the time I am in the castle, the clock is stopped while I manage it.
- At any time I can press Play to let time flow. Time flowing is what makes things happen: new missions appear, training and smithing finish, the wounded recover, a squad arrives and its mission starts.
- The clock stops by itself the moment one of those happens, and I am back in a paused castle.
- This is the campaign's clock, not hours of my day. Nothing makes me wait in the real world.

Missions
- Missions appear at the War Table. Each shows where it is, how long the journey takes, what kind of enemy is there, what it pays, and when the chance expires.
- I choose a squad of up to four for each mission. Several squads can be out at once.
- A squad takes time to travel there and time to come back. When it arrives, the fight starts.
- The fight is the 2D grid fight as it stands today, with counterattacks and the other changes from my notes.
- Three mission types, each giving me a reason to move forward instead of backing up and waiting. They are my answers to the problem in my sixth note on the grid fight:
  - Rescue. Allies or captives are held across the map and are lost if I am too slow. Someone I save can join my roster.
  - Kill count. The mission ends when my fighters have brought down a set number of enemies each, and a fighter who reaches the count leaves the field. So I plan who kills what, and when.
  - Reinforcements. More enemies keep arriving, some behind or beside me, on squares marked a turn ahead. Waiting makes it worse.
- docs/GRID_NEXT.md has a proposal with related ideas. Take what these three missions need from it, such as a larger map or enemies in groups. Its other parts are not approved; do not build them.
- Each mission at the War Table shows its type.
- While a squad is away, its fighters are not at home: they cannot train, and cannot go on another mission.
- After a fight, wounded fighters need the Infirmary before they can go again.
- So the real choice at the War Table is who I can spare, not only who is strongest.

A campaign to give it stakes
- A threat to the realm that grows over time and grows faster when I let missions expire (Claude's call).
- A final battle at the end. The prototype covers about two years of calendar and eight to ten missions.
- Losing a fight does not end the run. Losing the final battle, or letting the threat fill, does.

Look
- 2D. A painted castle for the home screen and a painted scene for each facility, by our backdrop recipe. Existing portraits for the people. The grid fight keeps its sprites.

WHAT I WANT TO LEARN
- Is the time between fights mine now?
- Does travel time make sending a squad a real choice?
- Do I use the whole roster, or the same four?
- Do the three mission types make me push forward?

MEASURE AND REPORT
These do not show it is fun. They show where it may be hollow.
- Choices I make against screens the game deals me, over a whole campaign. Last time it was about 32 against 215.
- How many of my 15 fighters see a fight, and how often sending the four strongest is the best choice. It was 52% of the time before.
- How often I am waiting with nothing worth doing while the clock runs.
- How long the campaign takes.
- In each mission type, does a scripted player who backs up and waits do worse than one who pushes forward? That is the point of them.
If the same four always go, or there is dead waiting, change the numbers and tell me what you changed.

NOT IN SCOPE
Children growing up to fight, marriages, more than about two years of calendar, new classes, 3D, new fight rules beyond what the three mission types need. Ages should still tick and families should still show. Put ideas in IDEAS under a "Castle" heading. One thing to write down and not build: how generations would work on this calendar, so that children and grandchildren arrive while I still care. Last time only about 3 in 100 fielded fighters were grandchildren.

MONEY
fal only, through the key that is attached automatically (you cannot see it; do not look for it), and only for the painted castle, the facility scenes and sound. Budget $10 total, no single call over $1. Log every paid call in COSTS.md with a running total. Stop at $10 and finish with what you have. Never buy, subscribe or sign up for anything. Nothing from the internet.

RULES
The six Always rules in KellyNToast1's RULES.md apply. Triggered rule that applies: money. Work on your own branch. The page opens in under 5 seconds on a laptop with no freeze. Any place I enter a score must take one decimal. Memory compression is not a reason to stop: keep a handoff current in the repository, re-read it and this kickoff after any compression, and carry on. Say plainly what you could not check, and ask me to open the page before you call it done.

ORDER OF WORK
1. The castle home screen and the five facilities, plain, with the calendar and its Play button. Deploy and tell me the link.
2. Missions, squads, travel and the fight on arrival, then the three mission types. Deploy.
3. Training, forging, healing, the threat and the final battle. Deploy.
4. The paintings, the measurements, a fresh reviewer and one more pass. Deploy.
If time runs short, stop after the last finished step and say so.

DONE WHEN
- The campaign is live on a link that works on my laptop and can be played start to finish, won and lost.
- Your automatic check has played a whole campaign with real clicks, including two squads out at once, and you have opened its screenshots.
- A fresh reviewer that did not build it has played and said what it was deciding at the War Table and what it did while squads were away.
- The measurements are in your report.

REPORT
The link first. Then: the facilities and what each does; how missions, the three mission types, travel and the threat work, with the numbers; the measurements; your note on generations; what you could not check; your own read. Give the model you ran on. Then ask me for:
- a fun score for the campaign, 1 to 5 with one decimal (4 = good enough to ship on Steam);
- whether the time between fights felt like mine;
- whether travel time made sending a squad a real choice;
- how many of my fighters I used, and whether I wanted to;
- which facility I visited most and which I ignored;
- which mission type I liked best, and whether I still backed up and waited;
- a look score for the castle.
After my answers, update prototypes/2026-12-24-royal-squad-castle/README.md and add a "Royal Squad, castle and campaign" entry to the Royal Squad rows of prototypes/BOARD.md in KellyNToast1 with my scores, the date in Los Angeles time and my words quoted exactly, add your REPORT.md to that folder, and merge. End with "Anything annoy you this session?", write the LOG.md row and run the time log last.

Finish within 8 hours. You have my approval for everything inside this task and these repositories, so don't stop to ask. The exceptions are spending beyond the budget, deleting my files, messaging anyone or making anything public beyond this repo's usual page. If you hit one of those, skip it, finish the rest and tell me at the end. If you find unrelated problems, list them at the end. Don't fix them.
