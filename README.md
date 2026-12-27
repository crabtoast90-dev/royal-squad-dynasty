# Royal Squad: dynasty prototype

**Play: https://crabtoast90-dev.github.io/royal-squad-dynasty/**

Raise a squad over 32 years, with one real fight a year and a boss at the end of every eight. It joins two earlier prototypes: the dynasty (cards, growth moments, pairings, children) and royal-squad-combat (the auto-battler with reactions). It asks whether building and growing a squad across many real fights stays interesting. Design: `docs/Royal_Squad_Pitch.pdf`.

**The grid fight (a separate page): https://crabtoast90-dev.github.io/royal-squad-dynasty/grid.html** Fighters you control on a board: four missions on large maps, and three small boards. Rules in `src/grid/`, numbers in `src/grid/data.js`, measurements in `BALANCE-GRID.md` (`npm run grid`), its check `npm run check:grid`.

**One era with grid fights: https://crabtoast90-dev.github.io/royal-squad-dynasty/grid-era.html** The live game's year with a grid fight every second year in place of the auto-battle: `src/grid/year/`, its check `npm run check:era`.

**The castle and the campaign: https://crabtoast90-dev.github.io/royal-squad-dynasty/castle.html** Run a castle for two years on a calendar only you start: send squads on missions, train, forge and heal, then hold the walls. `src/castle/`, measurements in `BALANCE-CASTLE.md` (`npm run castle`), its check `npm run check:castle`.

**The castle with 3D fights: https://crabtoast90-dev.github.io/royal-squad-dynasty/castle-3d.html** The same castle, whose missions are fought in 3D on Othercide's rules (a timeline, 100 points a turn). `src/castle3d/` and `src/fight3d/`, measurements in `BALANCE-CASTLE3D.md` (`npm run castle3d`), its check `npm run check:castle3d`, handoff `docs/CASTLE3D_HANDOFF.md`.

The start screen also opens the 20-year version that came before it, with simulated battles.

How it was built and why: `PLAN.md` (what shipped, what is next), `DECISIONS.md` (every call), `BALANCE.md` (the simulation against the targets), `DESIGN.md` (the look), `COSTS.md`, `CREDITS.md`, `LOG.md`.

## For developers
- Run locally: `npm install`, then `npm run dev`.
- Self-check: `npm run check` (rules in Node, then both modes on laptop and phone, screenshots in `check-output/`). `npm run check -- --only=era8` runs just the eight-year era; `npm run check -- --url=https://crabtoast90-dev.github.io/royal-squad-dynasty/` checks the live site.
- Balance: `npm run sim` rewrites `BALANCE.md`; `npm run sim -- --old` rewrites `BALANCE-20-YEARS.md`.
- Numbers: `src/dynasty/era8.js` (the eight-year era), `src/combat/data.js` (the fight), `src/dynasty/data.js` (the 20-year version).
- Address options: `?seed=N` picks an era, `?mode=era` or `?mode=dynasty` skips the start screen, `?year=N` lets the simple player play up to year N, `?tune=name:value` tries a number, `?debug` shows FPS.

**What it could look like: https://crabtoast90-dev.github.io/royal-squad-dynasty/art.html** Concept pictures: one fight in nine styles, and thirteen big moments. Check: `node scripts/check-art.mjs <folder>`.
