# The castle with 3D fights: handoff

Live: https://crabtoast90-dev.github.io/royal-squad-dynasty/castle-3d.html (kickoff 27, 2026-12-26). It joins two things that passed on their own: `castle.html` (which stays as it is) and the lab's 3D fight on Othercide's rules, Lightfast. Both were copied, nothing old was changed.

## Where each step stands
| Step | State |
|---|---|
| 1. The fight's rules | done |
| 2. Six classes, eighteen attacks and abilities | done |
| 3. The castle around it | done |
| 4. Six figures of our own | done: all six generated; two fix rounds after two blind looks at unlabelled stills |
| After that | sounds for bow, blades and spells; two fresh players on the first two missions; scored fun 4.4, look 4.2, figures 4.4 (Brian, 2026-12-27, one fight). Next, his ideas: pictures that set an art direction, bigger maps |

## Files
- Fight: numbers, classes, skills, enemies, boards `src/fight3d/data.js`; rules `rules.js`; scripted players `players.js`; no picture in any of them. Screen, controls and tooltips `play.js`; 3D picture and camera `view.js`; the place `scene.js` (each of the four places is a light and a turn of the window's colors, `PLACES`); effects `fx.js` (a new one must be drawn once in `ready()`); glow and the guard against broken pixels `post.js`; cages and burning gates `props.js`; which figure and moves each class has `bodies.js`, figures in `figure/` (generated ones loaded by `made.js`, their moves `hero-clips.js`; a Lightfast stand-in fights if one does not load); icons `signs.js`; sound `audio.js`; colors `theme.css`.
- Castle: numbers `src/castle3d/data.js` (a copy; its own are marked 3D), rules `sim.js`, boards for a mission `missions.js`, scripted campaigns `bots.js`, chance to win `odds.js` (refit with `npm run castle3d -- --odds` after any change to a fight), screens `view.js`, words that teach `lessons.js`, page `main.js`. Everything else (people, scenes, sound, looks) comes from `src/castle/`.
- `npm run castle3d -- --write` writes `BALANCE-CASTLE3D.md`. `--tune=foe.hit.1:300` tries the castle's numbers, `--fight=skills.sword.hit:120` the fight's.
- `npm run check:castle3d` (add `-- --no-build --only=rules|mission|save|kinds|last` to run pieces side by side): one mission from the War Table to the squad coming home with real clicks, a fight closed and picked up again, every second ability, the last day.
- A figure: pictures `tools/fight3d/pics.py`, models `models.py`, paid calls `gen.py` (own ledger `hero/fight3d/calls.jsonl`), which way a part faces `facing.py`, where its joints are `ruler.py` and `joints.py`, the numbers `fit.py`, joined by `assemble.py <class>`, small copies of the sources `archive.py`. Stills of one move: `node scripts/figure-shots.mjs <folder> --who=rogue --do=knives,walk --side`.
- Pictures of any fight: `node scripts/castle3d-look.mjs <folder> --fight=5 --job=camps`.
- Playing by hand from screenshots: `node scripts/castle3d-hand.mjs` (says how at its top). The Confirm button with a real mouse: `scripts/castle3d-confirm.mjs`. How long a fight takes to watch: `scripts/castle3d-length.mjs`. The page as a player has it, timed: `scripts/castle3d-real.mjs <folder> [address of the site, without the page]`.
- Hooks: `?test`, `?seed=N`, `?q=low`, `?noclose` (no close camera), `?debug` (frame rate), `window.__castle3d`.

## The Rogue's painted Finish
Builds up over one turn (`FINALE.from`): first kill `stroke()`, second `eyes()`, from the third on `ending()`, which waits while `again()` says one more Finish is possible and otherwise comes at the end of the turn. What follows describes the parts.

Plays in `ending()` of `src/fight3d/play.js` when a Rogue's Finish kills: the eyes (`cutin.js`), the painted scene and the victory poster (`finale.js`, a plain 2D canvas), times and sizes in `FINALE` (`data.js`), look in `finale.css`. Pictures: `public/fight3d/eyes/<portrait>.webp` for every portrait (a new portrait without one shows the portrait itself), `public/fight3d/finale/` for the cut-outs, made by `tools/art/eyes.py` and `finale.py`. A new enemy needs a cut-out and its height in `FINALE.tall`, or its kills play the ordinary blow. The art page plays the same pieces through `src/art/finish.js`. Pictures along it: `node scripts/castle3d-finish.mjs <folder>`; check: `--only=finish`.

Try it at once: `castle-3d.html?try=finish` (`src/castle3d/try.js`; `&n=3` starts at the fourth Rogue). Checked by `--only=finish`.

Loading over a weak line: `src/fight3d/fetch.js` (a few files at a time, a percentage, tries again); checked by `node scripts/check-dropped.mjs`.

## The drawn battlefield (a test, `drawn.html`)
Could the whole fight be drawings? `src/paper/`: numbers `data.js`, the space, drawings and camera `stage.js`, the small stand-in fight `main.js`. Everything is drawn from the back to the front without depth, so drawings never cut into each other. Sheets: words `tools/art/paper.py` (its output goes to `gen.py`), cut apart by `paper_pack.py` into `public/paper/` and `poses.json`; where the feet stand is corrected by hand in `paper-feet.json`. Check and pictures: `node scripts/drawn-look.mjs <folder> phone|laptop [site]`. Not connected to the castle or its rules. Three heroes, each with their attacks (`arts` in `data.js`); effects are drawings too (`fx-` in `poses.json`): `fx`, `aim`, `pop`, `flat`, `fire` in `stage.js`; lights are entries in `stage.lights`, worked out per figure in `shine()`. A pose nobody drew falls back through `instead`.

## The rules in short
100 points a turn. End with 50 or more left and the fighter is back at 50, otherwise at 100. Sides 1.25, backs 1.5. Nothing costs Health. Nobody dies. A fight is saved after every order and played again from the start when opened, so a change of rules restarts a half-played fight.

## Known and left
- Fighters lean into a large enemy at contact; all six are hit the same way; the bowstring breaks up at a distance.
- The portraits show faces in uniform, the figures are masked and armored: one figure serves everybody of a class.
- An enemy still strikes back once at a basic attack from the front (the Toller and the Warlord, as in the study). Nothing a fighter does spends their own Health.
- Four places are one nave in four lights.

## The castle's real fight, drawn (`castle-3d.html?try=drawn`, a test)
**Where it stands (2026-12-29, session closed by Brian).** The leading candidate for the art; 3D stays open and depends on Kelly's work. His last word: "They flow pretty well, walking looks a bit better". Offered and not decided, so do not start unasked: the first Rogue's run redrawn without a mannequin, bolder, three sheets, $0.80 at most, then the others for about $2.40.

Only the picture is swapped (Brian: "I also want you only swapping in the art"). Rules, timeline and controls are `src/fight3d/`; `play.js` takes an `art` option (`src/drawn/art.js`: view, portraits, what to load) and, where the view asks for it, waits a little longer before a big blow lands (`pace`). Without `art` nothing changes.
- Numbers, and every attack drawing by drawing: `src/drawn/data.js` (`moves`: pose, milliseconds, forward, up, event). The view, which answers the same calls as `src/fight3d/view.js`: `view.js`. Bloom, waves, speed lines: `lens.js`. Sparks and scraps: `bits.js`. Start page: `start.js`. The two fights and their strength: `setup.js`. Nothing is saved.
- Drawings: words `tools/art/drawn.py`, cut and packed by `drawn_pack.py` (about 3 minutes; `public/drawn/`, and `small/` for phones) with corrections by hand in `drawn-feet.json`; portraits `drawn_faces.py` after it. Large sheets in `hero/art/drawn/`.
- Runs, side views and a second person: `tools/art/guide.py` draws posed mannequins (angles by hand, one line a pose), `tools/art/move.py` the words that make the model copy them. A new person of a class: a design sheet from the portrait first (`rogue2`), then the runs and poses with the first person's sheets as the pose reference. About $1.05 a person, 48 drawings.
- After any change to who is drawn how: `node scripts/drawn3d-teams.mjs [address]` (six seconds) loads every fighter in both fights. The class is `warrior`, the drawings `knight` (`N.who`).
- `drawn-feet.json`: `color` evens out a paler sheet, `same` shows another drawing in place of a bad one. Two of the Warlord's walks repeat a leg, so their order is mended there. `near`: a sheet whose drawings almost touch. After changing a few sheets, `drawn_pack.py contact.jpg <name ...> --only` packs just those in seconds.
- Every class attacks from the side too (`<class>-act-side`, words `BOLD` in `move.py`, no mannequin on purpose: posed dummies cost style). Not from the side: the Rogues' Finish, being hit and falling of the other classes, the attacks of the Wick and the Warlord.
- Drawings are named `<figure>-<f|s|b>-<pose>`; the run is `r1` to `r6`, `go` and `stop`. A figure without them runs on `run1` to `run4`. Side drawings are used wherever they exist (`side()` and `choose()` in `view.js`). A person of their own is a `look` on the unit (`setup.js`), which the rules carry along and never read.
- Pictures: `node scripts/drawn3d-look.mjs <folder> <class|rogue2|foes|lord|start|win> [phone]`, walking alone `walk --as=rogue|toller|...`. As a phone gets it, with taps: `node scripts/drawn3d-real.mjs <folder> [address]`. Straight in: `&fight=host|lord&cast=rogue,mage,priest,hunter`.

## The film test (`castle-3d.html?try=drawn&film`, 2026-12-29)
**Shelved by Brian on 2026-12-29; the drawn version (`?try=drawn`) is the leading candidate.** More 3D, but the poses are more generic than the drawings, it still shows as flat when the camera turns, and it costs much more. Do not extend it unless he asks.

Does the drawn fight look more 3D with many frames of one body instead of a few drawings? The Rogue only: stance, run, stopping and Knives, 68 frames from each of five sides, mirrored to eight. In the first team the new and the old Rogue stand together. Without `&film` nothing changes.
- The moves: `tools/art/puppet/puppet.js`, a 3D dummy with poses by hand (`KNIVES`: time in frames and a pose; `run()`: one cycle), cape and hair that hang. `node tools/art/puppet/film.mjs <folder> 0,45,90,135,180` films it in about 20 seconds. 0 comes towards us, 90 faces left, 180 goes away.
- The painting: `tools/art/film.py <folder> turn` (one picture, five sides, the look every clip copies), then `clip:sf:<side>:<try>`; the output goes to `gen.py`. $1.25 a side at most, five seconds, both moves in it.
- The frames: `film_pack.py <folder> [contact.jpg]` keys out the green, finds the frame for each moment of the dummy, evens the colour (`film-pick.json`: kept clips, tone). The dummy's camera is known, so where she stands is known: nothing is placed by hand.
- In the fight: `src/drawn/film.js` (a `DrawnView` with other drawings for the unit whose look is `film`), numbers `N.film` in `data.js`.
- Measured: 340 frames, 4.9 MB (phones 2.3 MB), 213 MB of graphics memory unpacked (phones 77 MB). Memory is the limit, not storage: a whole team like this needs compressed textures and frames loaded by need.
- Look: `node scripts/drawn3d-film.mjs <folder>` (both Rogues run, stab, and the camera goes round, as pictures and video), `drawn3d-look.mjs <folder> rogue --film`, `drawn3d-real.mjs <folder> [address] --film`.
