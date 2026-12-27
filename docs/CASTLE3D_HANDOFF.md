# The castle with 3D fights: handoff

Live: https://crabtoast90-dev.github.io/royal-squad-dynasty/castle-3d.html (kickoff 27, 2026-12-26). It joins two things that passed on their own: `castle.html` (which stays as it is) and the lab's 3D fight on Othercide's rules, Lightfast. Both were copied, nothing old was changed.

## Where each step stands
| Step | State |
|---|---|
| 1. The fight's rules | done |
| 2. Six classes, eighteen attacks and abilities | done |
| 3. The castle around it | done |
| 4. Six figures of our own | done: all six generated; one fix round after a blind look at unlabelled stills |

## Files
- Fight: numbers, classes, skills, enemies, boards `src/fight3d/data.js`; rules `rules.js`; scripted players `players.js`; no picture in any of them. Screen, controls and tooltips `play.js`; 3D picture and camera `view.js`; the place `scene.js` (each of the four places is a light and a turn of the window's colors, `PLACES`); effects `fx.js` (a new one must be drawn once in `ready()`); glow and the guard against broken pixels `post.js`; cages and burning gates `props.js`; which figure and moves each class has `bodies.js`, figures in `figure/` (generated ones loaded by `made.js`, their moves `hero-clips.js`; a Lightfast stand-in fights if one does not load); icons `signs.js`; sound `audio.js`; colors `theme.css`.
- Castle: numbers `src/castle3d/data.js` (a copy; its own are marked 3D), rules `sim.js`, boards for a mission `missions.js`, scripted campaigns `bots.js`, chance to win `odds.js` (refit with `npm run castle3d -- --odds` after any change to a fight), screens `view.js`, words that teach `lessons.js`, page `main.js`. Everything else (people, scenes, sound, looks) comes from `src/castle/`.
- `npm run castle3d -- --write` writes `BALANCE-CASTLE3D.md`. `--tune=foe.hit.1:300` tries the castle's numbers, `--fight=skills.sword.hit:120` the fight's.
- `npm run check:castle3d` (add `-- --no-build --only=rules|mission|save|kinds|last` to run pieces side by side): one mission from the War Table to the squad coming home with real clicks, a fight closed and picked up again, every second ability, the last day.
- A figure: pictures `tools/fight3d/pics.py`, models `models.py`, paid calls `gen.py` (own ledger `hero/fight3d/calls.jsonl`), which way a part faces `facing.py`, where its joints are `ruler.py` and `joints.py`, the numbers `fit.py`, joined by `assemble.py <class>`, small copies of the sources `archive.py`. Stills of one move: `node scripts/figure-shots.mjs <folder> --who=rogue --do=knives,walk --side`.
- Pictures of any fight: `node scripts/castle3d-look.mjs <folder> --fight=5 --job=camps`.
- Hooks: `?test`, `?seed=N`, `?q=low`, `?noclose` (no close camera), `?debug` (frame rate), `window.__castle3d`.

## The rules in short
100 points a turn. End with 50 or more left and the fighter is back at 50, otherwise at 100. Sides 1.25, backs 1.5. Nothing costs Health. Nobody dies. A fight is saved after every order and played again from the start when opened, so a change of rules restarts a half-played fight.
