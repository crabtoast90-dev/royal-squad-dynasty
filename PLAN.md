# Plan

Each item can be pasted alone into a fresh session. Every session reads `CLAUDE.md` and `docs/Royal_Squad_Pitch.pdf` first, follows the merge rule, adds steps to `npm run check` for what it builds, and reruns `npm run sim` if it touches anything in `src/dynasty/`. **Major** items start with a short options note in `DECISIONS.md`.

**Lanes:** items in different lanes can run at the same time. "After X" means wait until X is merged.
**SHARED files:** `src/main.js`, `index.html`, `src/style.css`, `scripts/check.mjs`, `scripts/sim.mjs`, `src/dynasty/sim.js`, `src/dynasty/data.js`, `src/dynasty/content.js`. An item that touches one names it; before merging, a reviewer agent that did not build the item reads its diff and screenshots.

## Setup
- [x] **0. Setup.** Kit starter copied and checked untouched; the sim with all prototype content as data; `npm run sim` and the first BALANCE.md (11 of 13 targets; three candidate sets pass all 13); DESIGN.md and one sample card screen; Pages deploy.

## Decision waiting on Brian
- [x] **D1. Pick a tuning set.** Brian picked B (Fewer children), now the current numbers. Brian picks A, B, C or none in BALANCE.md (each turns on "house dominance", a rule fill-in that needs his OK). The session copies the set's numbers into `src/dynasty/data.js`, reruns `npm run sim`, quotes the headline, logs the call in `DECISIONS.md`. SHARED: `src/dynasty/data.js`.
  *Done when:* BALANCE.md shows the current numbers passing 13 of 13.

- [ ] **D2. Third options for two-option and no-pick cards.** Waits on Brian: third options (his to write, or Claude drafts for his OK) for Growing close, A child is born, Wed or parted and Downed, so every card but the class card is one of three. Then add them to `src/dynasty/content.js` and the sim, rerun `npm run sim`. SHARED: `src/dynasty/content.js`, `src/dynasty/sim.js`.
  *Done when:* every card except Coming of age offers three options and all targets still pass.

## Lane A: the year loop and card flow (feel slice: the two reveal cards)
- [ ] **A1. One full year on rails (major).** After the look score on the sample screen. A `dynasty` mode: the game brings each card in turn (all card types from the sim, including no-pick cards as "Continue"), then the lineup pick (5 of the available, tap to toggle, kept-apart pairs blocked, bond lines shown), the battle report (kills, downs, deeds, PLACEHOLDER label), the Spoils card (PLACEHOLDER), then the next year. A "next up" board (a strip or drawer, not a menu) shows each child's row filling in as genes are revealed: two stat grades at 4, gift and hair at 8, other stats and gift strength at 12, everything at 16. Feel slice: "The gift wakes" and "Coming of age" get a beat of anticipation, the reveal (a short animation, the portrait's hair turning from plain brown to the gift's color), then the pick; the class card shows all six named classes with their unique effect and bonus tags. All animation runs on the test clock. Files: `src/view/*`, `src/main.js`, `index.html`, `src/style.css`, `scripts/check.mjs` (SHARED).
  *Done when:* the check plays year 1 and year 2 through the real buttons on laptop and phone with the sensible bot's picks (`__game.bot()`), the browser era matches Node's digest, screenshots show the reveal before, during and after; a year takes 60-90 s by the sim's timing estimate; Brian gives a fun score.
- [ ] **A2. The whole era.** After A1. Play all 20 years to the boss and an end-of-era summary (who fought, who was born, the boss result). Save and resume in the browser (localStorage) so a 20-30 minute playtest survives a closed tab. Files: as A1.
  *Done when:* the check plays a full era at speed on laptop and phone, matching Node; resume restores the same card.

## Lane B: the auto-battle resolver
- [x] **B1. Believable battles that feed the cards (major).** Rework the PLACEHOLDER `src/dynasty/battle.js` so kills, downs and deeds read as believable: yearly battles that can be lost (today the sensible bot wins 100% of years 1-19), downs often enough that Scarred, Savior, Avenger and Last standing appear, each class's unique effect doing roughly what its text says, and a per-battle report the cards can quote ("Wren downed by the third raider; Tamsin avenged her"). Keep the bots' boss win targets passing. Files: `src/dynasty/battle.js`, `src/dynasty/data.js` (SHARED), `scripts/sim.mjs` (SHARED: add a battle section: win rate by year, downs per battle, deeds earned per era, damage share by class, how often each class active fires).
  Done 2026-12-06: round-by-round auto-battle, 15 of 15 targets (sensible bot wins 85% of years 1-19, random 69%; boss 59% / 4%; every deed trait in at least 16% of eras; classes 8-24% of damage). Brian approved the yearly win target. For Brian to confirm: Berserker refund once a battle, the fall-back rule, starting fighters left out of the class-share target (Garrick and Elinor's backfilled stats put Berserker and Galeshot at 28%). For B2: merge repeated save lines in the report.
  *Done when:* BALANCE.md's battle section shows a yearly win rate Brian approves, every deed trait earned in at least 10% of eras, no class under 5% or over 25% of damage, and all 13 targets still pass.
- [ ] **B2. Battle report screen.** After A1 and B1. The report card after each battle (kills, downs, deeds), feeding into Downed and Spoils. Files: `src/view/*`, `scripts/check.mjs` (SHARED).

## Lane C: portraits and the look
- [x] **C0. Look pass: make it feel like a game, not a website (Brian's 1.9: "Looks like a website, no portrait").** Before more UI is built on top. Bring Brian two or three one-screen mockups of the same "The gift wakes" card, each a different direction (for example: a full-bleed illustrated table with the card dealt onto it; a big framed portrait as the card's centre with text on banners; a stained-glass or tapestry treatment), using a real or generated portrait, not a silhouette. He scores them; the winner goes into `DESIGN.md` and `src/theme.css`. Files: `DESIGN.md`, `src/theme.css`, `src/style.css`, `src/view/*` (SHARED: `src/style.css`).
  *Done when:* Brian gives the chosen direction a look score of 3 or more.
  *Done 2026-12-06:* Brian scored the three mockups Table 3.5, Frame 3.7, Stained glass 2.8 and picked the framed portrait; it is now the look in DESIGN.md, theme.css and the sample card.
- [ ] **C1. Placeholder silhouettes everywhere.** Already in the sample (hair tinted by gift, tunic by house, child vs adult). Make sure every card, the lineup and the next-up board use `src/view/portrait.js`, with a streak for dual-domain. Files: `src/view/portrait.js`.
  *Done when:* screenshots show child and adult silhouettes for all four gifts and a dual.
- [x] **C2. The Homecoming portrait bank.** Done 2026-12-06: 19 of Brian's 21 portraits in the game, one per starting character, gift shown by frame color (the bank has no blue or gold hair; Brian: use them as they are). Later: a hair-matched set (recolor or more ComfyUI renders) would bring back the hair reveal. Brian's answers: the bank is his ComfyUI output folder (C:\ComfyUI\ComfyUI_windows_portable\ComfyUI\output), cleared for use, untagged; one portrait per character for now. To reach it the session needs the folder (shared through Remote Control, or uploaded to the repo under `refs/portraits/`). Then: tag each image by hair color (Fire red, Frost white, Storm blue, Light gold) and sex by looking, pick one per character matched to the gift, compress them into `public/portraits/`, credit them in `CREDITS.md`. Files: `public/portraits/`, `src/view/portrait.js`, `src/dynasty/content.js` (SHARED).
  *Done when:* every starting character and every generated child shows a real portrait whose hair matches the gift, on laptop and phone.

## Ship
- [ ] **E1. Playtest fixes.** After Brian's 20-30 minute playtest. Each feedback note becomes a line here first, with his OK.
- [ ] **E2. Release check.** Last. Live-site check, README and CREDITS complete, LOG.md up to date, final `npm run sim`.

## Next session starts here
C0 is done: the framed portrait (Brian 3.7) is the game's look, in `DESIGN.md`, `src/theme.css` and the sample card (`src/view/card-view.js`, `src/style.css`); the mockups are gone. B1's battle is live. Next: A1 (the year loop) builds every card on the frame look (title ribbon, gilt-framed portrait glowing in the gift's color, brass name plate, reveal scroll, ribbon options; `portraitImg` in `src/view/portrait.js` draws the frame). B2 (battle report screen) waits for A1. Three battle calls are open for Brian (see B1). The gift still shows as frame color and seal; "Gold hair" wording is Brian's to revisit.
For A1 when it touches the view (from the C0 review): move the hard-coded font sizes in `src/style.css` into theme.css, and replace the leftover colors in `src/view/card-view.js` and `src/view/portrait.js` ('#555', '#6b4a2e') with theme variables (the color check only scans .css).
