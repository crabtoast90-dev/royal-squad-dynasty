# Decisions

One dated line per decision. Lines marked *(my call)* are technical or design-gap calls Claude made; Brian can overturn any of them.

## Brian's calls (from the setup brief and the pitch)
- 2026-12-06: Royal Squad prototype 1: the dynasty layer alone, battles auto-resolved, one 20-year era on a web page for laptop and phone. Question: are the cards interesting enough to carry the time between fights?
- 2026-12-06: Content: Fire, Frost, Storm, Light; all six disciplines; the 24 named classes; a starting roster of 16 across four houses with the pitch's age spread; two-gene gift inheritance with odds on the pairing card; stat genes; traits; the pitch's prototype card set. Year 20 is a boss.
- 2026-12-06: Placeholders, flagged on screen: Spoils rewards, the battle, portraits. Out of scope: tactical combat, equipment, narrative, meta progression, Stone and Shadow, permanent retiree bonuses, mission choice, same-sex pairings.
- 2026-12-06: Feel target: the age-8 "The gift wakes" card and the age-16 class card; polish goes there only. A year should take 60-90 seconds.
- 2026-12-06: Balance targets as listed in `src/dynasty/data.js` (`targets`), checked by `npm run sim`.
- 2026-12-06: Stack and workflow from the game kit's starter (Vite, Pages on push to main, `npm run check`, `npm run sim`, `npm run log-time`, feedback notes).

- 2026-12-06: Look score for the sample card: 1.9. No fun score yet (no playable loop).
- 2026-12-06: Long term, every card is a pick of one from three, except the class card (all six disciplines). Cards that have two options or none today (Growing close, A child is born, Wed or parted, Downed) need third options written; see PLAN.md D2.
- 2026-12-06: "Main stat" means the stat a class's abilities scale off in some way (sometimes a second stat too). The current mapping fits: Warrior Might, Duelist Finesse, Archer Finesse, Battlemage Vigor, Spellblade Might, Mage Gift.
- 2026-12-06: The "elder role" card on stepping down is defined later; skipped for now.
- 2026-12-06: House dominance ("house blood runs strong") at 75%: when a child carries its house's founding gift and another, the house's shows 75% of the time. The 15-35% off-house target is not Brian's and not important now: report only.
- 2026-12-06: Seasoned cards' general traits: the pitch's innate traits were AI drafts; Claude drafts a set of earned (not innate) general traits the same way: Steadfast, Keen eye, Battle-hardened, Swift, Gift-touched, Tactician, Inspiring (content.js). Innate traits are no longer offered on adult cards.
- 2026-12-06: Bonds can build in childhood, so children can be well bonded when they turn 18 and pair quickly. Cycle timing is fine for now.
- 2026-12-06: Coming-of-age rhythm missing by a little in era 1: OK.
- 2026-12-06: Tuning set B ("Fewer children") adopted for now: childhood bond 0.3 a year, 15% hidden off-gifts in starting families, dual-domain 4%, further children 10% a year at least 5 years apart, growing close at bond 4, boss health 900.
- 2026-12-06: Look feedback on the sample card (1.9): "Looks like a website, no portrait." Next look pass must make it feel like a game, and real portraits matter.
- 2026-12-06: Portraits: the Homecoming ComfyUI output folder (Brian's PC: C:\ComfyUI\ComfyUI_windows_portable\ComfyUI\output) is cleared for use here. One portrait per character for now (no separate child and adult). Files are not tagged by hair color, age or sex: Claude tags them by looking.
- 2026-12-06: Portrait bank (21 images, tagged in refs/portraits/TAGS.md) has red hair 3 times, white once, no blue or gold. Brian: "use them as they are for now". The gift shows as the portrait's frame color instead of the hair (plain until the gift is known, two colors for a dual).
- 2026-12-06: Battle rewards being equipment or resources is intentional: milestones are the character-specific growth, equipment can be a battle reward. Equipment stays out of this prototype; Spoils stay placeholders.

## C0 look mockups (major item): three directions for Brian to score
Brian scored the sample card 1.9 for look ("Looks like a website, no portrait"). Three one-screen mockups of the same "The gift wakes" card (the sim's real sample card: Agatha, 8, House Ashford, Light, the three tutors), each with her real portrait large, reached with `?mode=look&dir=1|2|3`, the "Look mockups" start-screen entry, or the switcher at the bottom of the page:
1. **The table.** A candlelit council table fills the screen; the card is dealt onto it as a worn parchment card (tilted, deckled edges, burnt rim, a real drop shadow); the portrait is a mounted plate in the gift's color; the three tutors are smaller cards dealt beside it, and the chosen one lifts and gets a wax seal. Going for: a tabletop game you are sitting at.
2. **The framed portrait.** The portrait is the card: a big gilt frame glowing in the gift's color, sealed at the bottom with the gift's name; the title and "A tutor" on crimson ribbons, the name on a brass plate, the gift on a scroll, the tutors as ribbon banners. Going for: a family gallery, the child's moment as a ceremony.
3. **Stained glass.** The card is an arched window: lead lines, glass border pieces, a fan of lead in the arch, the portrait in the central lancet under a halo of the gift's color, text on pale painted glass, the tutors as lower panes that light up (the rest go dark) when chosen. Going for: the gift as something sacred, a chapel moment.
Not decided: which wins. Brian scores each 1-5; the winner moves into `DESIGN.md`, `src/theme.css` and the sample card, and the other two are deleted.

## Card scheduler (major item): three ways considered
How the sim decides which cards a year holds.
1. **A fixed year pipeline with due dates and trigger rules.** Each year runs the same phases; milestone cards are due by age, follow-ups (a birth the year after a pairing) by date, and event cards are rules checked in a fixed order ("is there a pair over the bond threshold?"). This is how Crusader Kings III fires events: script hooks (on_actions) at set moments, each event guarded by triggers ([CK3 wiki, Event modding](https://ck3.paradoxwikis.com/Event_modding)). Predictable, easy to cap, easy to test; the order is authored.
2. **A storylet deck.** Every card is a storylet with conditions ("qualities") and a weight; each year draws from the cards whose conditions hold ([Emily Short, Beyond Branching: quality-based and salience-based narrative](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/)). Flexible and good for variety, but milestones are fixed by age in the pitch, so a draw would add randomness the design does not want and make "about four a year" harder to hold.
3. **A scheduled event queue.** When something happens, it puts its future cards on a timeline (a birth schedules the age 4, 8, 12, 16 cards; a pairing schedules the birth) and each year pops what is due ([Nystrom, Game Programming Patterns: Event Queue](https://gameprogrammingpatterns.com/event-queue.html)). Precise, but stored future events go stale when people die, retire or part, and need cleaning up.
- 2026-12-06: **Picked 1** *(my call)*. Due dates are worked out fresh from the roster each year (age divisible by 4; pairing dates), so nothing goes stale; event triggers are checked when the card is reached, so an earlier card in the same year (a coming-of-age that fills the roster) changes what follows. Order: births and wed-or-parted results, children's milestones (youngest first), adult milestones, then Growing close, Another child, Recruiting. Cap: 7 cards before the lineup; when a year is full, events wait a year and adult milestone cards (Seasoned, Mastery) slide one year.

## Claude's calls where the pitch is silent *(my call)*
- 2026-12-06: Main stat per discipline (the pitch uses "main stat" for Paragon, Parent's class and Natural fit but never names them): Warrior Might, Duelist Finesse, Archer Finesse, Battlemage Vigor, Spellblade Might, Mage Gift. *(my call)*
- 2026-12-06: House names and colors: Ashford (Fire, crimson), Winterholt (Frost, slate), Galewyn (Storm, blue), Dawnmere (Light, gold). Character name pools are placeholder medieval names. *(my call)*
- 2026-12-06: Starting roster: elders Agnes 66 (Fire mage) and Ulric 63 (Light warrior); fighters 52, 44, 39, 37, 34, 27, 23, 19, two of each domain; two married couples among the fighters (Osric & Elinor, Maud & Roderick) who parent five of the six youngsters; the 15-year-old is Garrick's son (mother not on the roster). Teens 15 and 14; children 10, 7, 4, 1 (spread so their cards fall in different years). *(my call)*
- 2026-12-06: Starting characters get the cards they would already have had, picked sensibly (best stat, then main stat), so a 44-year-old is stronger than a 19-year-old. *(my call)*
- 2026-12-06: Elders get no milestone cards; children's cards and fighters' cards follow the pitch's ages; Seasoned at 20, 24, 28, 36 and every 4 years after; Mastery at 32. *(my call)*
- 2026-12-06: Mentor slots: 3. Elders leave the roster at 70 so slots turn over (the pitch says nothing about old elders). *(my call)*
- 2026-12-06: "Who steps down" offers the three oldest fighters (other than the newcomer). The hard stop at 60 retires a fighter with no card. *(my call)*
- 2026-12-06: A pairing guided together gives "A child is born" the next year; "Wed or parted" the year after that. The parent who rears sits out the birth year's battle. *(my call)*
- 2026-12-06: Pairing needs both fighters 18 or older, unpartnered, not parent/child or sharing a parent, never guided apart. A parted pair is not offered to each other again. One Growing close card a year at most. No births to mothers over 42. *(my call)*
- 2026-12-06: Marriage odds: 55% base, +3% per bond point over the threshold, Devoted +30%, Restless -20% each, kept between 10% and 95%. *(my call)*
- 2026-12-06: Dual-domain 4% when a child's two genes differ; otherwise house dominance (Brian's call above) or 50/50 when neither gene is the house's. *(my call)*
- 2026-12-06: Childhood bond: every pair of children aged 8+ and at most 4 years apart gains 0.4 bond a year (siblings too, though they are never offered as a pair). The drafted general traits' battle effects are placeholders like the class effects. *(my call)*
- 2026-12-06: Stat genes graded 1-5 (shown as Poor/Fair/Good/Strong/Exceptional); a child's grade is the parents' average plus -1/0/0/+1. Innate traits each pass with 40%. Squire year: bond +1, 30% chance of one of the fighter's inheritable traits. Elder tutor: 50% chance of one of the elder's inheritable traits. *(my call)*
- 2026-12-06: Hardy/Prodigy/Quick/Strong-boned: +1 to their stat at every milestone card. A deed trait is offered at the next adult card only. Training names a random stat. *(my call)*
- 2026-12-06: Recruits: 18-26, already classed (discipline matching their best stat), join the house of their gift; drives fire only when the fighter roster is short (60% a year, certain when 2+ short). Card shows gift, class and two stat grades; the rest hidden. *(my call)*
- 2026-12-06: Bonds: +1 per battle fielded together; passive +1% damage per bond point with fielded allies (cap 8%); married pair fielded together +10%. Starting fighters begin with bond 2 with each other (married 6). *(my call)*
- 2026-12-06: Aging: battle strength 80% at 16 rising to 100% at 25, flat to 40, then -1.5% a year (Late bloomer 30 and 45). *(my call)*
- 2026-12-06: Spoils placeholder: one-battle supplies (Whetstones, Field dressings, Scouts' report, New banners), three offered. *(my call)*
- 2026-12-06: Battle placeholder: rounds; each fighter alternates discipline ability and gift ability (Light heals), class actives every third round; each class's unique effect is a rough number in content.js; enemies grow 3% a year; boss + 4 escorts in year 20; later eras start 15% stronger (80-year report only). *(my call)*
- 2026-12-06: Cards per year counts cards before the lineup; after-battle cards (Downed, Spoils) are reported separately. Children target passes when 90% of years have 3-6. *(my call)*
- 2026-12-06: Sample screen and look proposal (DESIGN.md): parchment cards, crimson banner, Cinzel and EB Garamond fonts bundled (no outside requests). *(my call)*
- 2026-12-06: Portrait picks: Agnes (Fire) and Garrick (Fire) get the red-haired portraits, Tamsin (Frost) the white-haired one; the rest of the starting roster by sex and a rough look for age. Anyone born or recruited gets a fixed pick from their id among portraits of their sex whose hair matches no gift (so a child's hair never gives the gift away early); they can share a face with someone else. The two party-hat portraits are left out. Caption reads "Stand-in portrait". *(my call)*
- 2026-12-06: C0 mockups keep their own colors in one named palette block per direction at the top of `src/look-mockups.css` (`--look-t-*` table, `--look-f-*` frame, `--look-g-*` glass), not in `src/theme.css`, so the game's look is unchanged until Brian picks; `npm run check` allows colors in that block only. They use their own class names (`look-*`), not `.card`/`.option`/`.tag`, so the sample card is untouched. The gift's color still comes from content. *(my call)*
- 2026-12-06: Three AI-generated placeholder images for the mockups (fal.ai, FLUX.1 dev): a candlelit tabletop, an empty gilt frame (background cut away so the portrait sits inside it), a stained-glass window used as glass texture and a blurred backdrop. In `public/look/`, all under 130 KB, credited in CREDITS.md. Everything else (parchment grain, ribbons, plaque, seals, lead lines, halo) is CSS. *(my call)*
- 2026-12-06: The mockups use larger copies of the portraits (560 px wide, `public/look/portraits/`, from the originals in `refs/portraits/`) so a big portrait stays sharp on a phone; the game's own 280 px portraits are unchanged. *(my call)*
- 2026-12-06: The look switcher sits at the bottom of the screen (clear of the feedback button) and keeps `?dir` in the address, so a reload or a shared link opens the same mockup. *(my call)*
- 2026-12-06: Dropped three.js and the kit's 3D models: this prototype has no 3D. The feedback screenshot draws a plain text picture of the card instead of a canvas render. *(my call)*

## Ambiguities and contradictions in the pitch (for Brian)
1. "Every card is a pick of one from three", but Coming of age shows six, Growing close and A child is born two, and Wed or parted and Downed have no pick. Built as the card set says.
2. Main stats are used but never named (see above).
3. Which gift gene shows is never said; with 50/50, ~60% of births differ from their house, against your 15-35% target (see BALANCE.md).
4. Seasoned offers "a general trait from the pool below", but that pool is innate traits; offering "innate" traits at 20+ is odd. Built as innate traits minus temperament.
5. The milestone table lists "On stepping down: career summary, elder role", but the prototype card set has no such card and no elder roles. Not built.
6. "Winning a battle pays a reward, as equipment or resources" vs "milestones are the only character growth" and "the form of rewards is still open": Spoils are one-battle placeholders.
7. Starting roster vs the coming-of-age target: 2 teenagers and 4 children all turn 16 inside era 1 (6 comings-of-age), so any child bred in years 1-4 pushes the rhythm under "every 3 years". The pitch's own cycle table wants a child born in year 1 fighting from year 17.
8. Cycle timing: the pitch has cycle 2 born around year 19 to parents who only come of age at 17; with pairing at 18+, bonds to build and a birth the year after, the sim gets cycle 2 around year 28.
9. "Late bloomer: peak years 30 to 45" vs a general decline from 40 (fine), but the start of the general peak (25) and decline steepness are open in the pitch.
10. Squad of 5 from 8 is as written; the pitch notes it may shrink with board size.
