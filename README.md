# Royal Squad: dynasty prototype

**Play: https://crabtoast90-dev.github.io/royal-squad-dynasty/** (`?seed=N` picks a different era, `?mode=sample` skips the start screen, `?tune=pairing.bondThreshold:5` tries a number by name, `?debug` shows FPS)

Prototype 1 of Royal Squad (design: `docs/Royal_Squad_Pitch.pdf`): the dynasty layer alone, with battles auto-resolved, over one 20-year era. It tests whether the milestone and event cards are interesting enough to carry the time between fights.

How it was built and why: `PLAN.md` (lanes and what shipped), `DECISIONS.md` (every call), `BALANCE.md` (the sim's report against the targets), `DESIGN.md` (the look), `LOG.md` (sessions, time and scores).

## For developers
- Run locally: `npm install`, then `npm run dev`.
- Self-check: `npm run check` (Node determinism, then laptop and phone headless runs, screenshots to `check-output/`). `npm run check -- --url=https://crabtoast90-dev.github.io/royal-squad-dynasty/` checks the live site.
- Balance report: `npm run sim` (rewrites `BALANCE.md`); `npm run tune-search` looks for tuning sets that pass every target. Numbers live in `src/dynasty/data.js`, content in `src/dynasty/content.js`.
- Code: `src/dynasty/` is the pure, seeded sim; `src/view/` only shows what it decided.
- Session time: `npm run log-time` (see `CLAUDE.md`).
