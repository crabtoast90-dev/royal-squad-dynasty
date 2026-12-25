# Design language: Royal Squad

How every UI screen looks. **Build every screen from this file and `src/theme.css`; change the look there, never per screen.** The values below are the same ones as in `src/theme.css` (`npm run check` fails if they differ).

**Reference: the framed portrait** (Brian's pick of three look mockups, look score 3.7; table 3.5, stained glass 2.8; 2026-12-06). Each card is a ceremony on a gallery wall: a dark oxblood wall with a faint diamond lattice and a spotlight from above; the subject's portrait is the card's centre, in a big gilt frame (`src/assets/frame.webp`, an AI-generated placeholder) that glows in the gift's color once the gift is known, with a wax seal naming the gift on the bottom rail. The title and the pick label sit on crimson ribbons with notched tails; the name on a brass plate; the reveal on a parchment scroll; the options as parchment ribbon banners with a crimson numeral medallion. Titles in an engraved capital face (Cinzel), body text in a book face (EB Garamond). The gift shows as the frame's glow and the seal (the portrait bank has no blue or gold hair yet); gift colors come from content (Fire red, Frost white, Storm blue, Light gold).

| Colors | Variable | Hex |
|---|---|---|
| Background (the gallery wall) | `--color-bg` | #140b0e |
| Background glow (wall top, start screen) | `--color-bg-glow` | #23121a |
| Wall lattice lines | `--color-wall-line` | #2f1a22 |
| Spotlight on the wall | `--color-spotlight` | #f6d79a2e |
| Vignette at the wall's edges | `--color-vignette` | #050203e6 |
| Panel (dark UI pieces) | `--color-panel` | #1f1a26e6 |
| Text on dark | `--color-text` | #f1e6cf |
| Accent (gold: titles, primary button) | `--color-accent` | #e3b85a |
| Line (gold frames and borders) | `--color-line` | #a8803c |
| Good | `--color-good` | #5fae6a |
| Bad | `--color-bad` | #c4433a |
| Bar track | `--color-track` | #2b2230 |
| Title shadow | `--color-shadow` | #2a1608 |
| Text on accent | `--color-on-accent` | #1d140a |
| Dim behind windows | `--color-scrim` | #0b0910cc |
| Card parchment | `--color-parchment` | #ecdfc2 |
| Parchment edge and dividers | `--color-parchment-edge` | #c9b48a |
| Ink (text on parchment) | `--color-ink` | #2b2118 |
| Faded ink (secondary text) | `--color-ink-soft` | #6b5843 |
| Ribbon highlight | `--color-heraldic-light` | #b8333f |
| Heraldic crimson (ribbons, numerals, bonus tags) | `--color-heraldic` | #8e1f2b |
| Ribbon shadow | `--color-heraldic-dark` | #4f0e16 |
| Heraldic blue (second tincture) | `--color-heraldic-2` | #1f3c6e |
| Portrait skin (placeholder silhouettes) | `--color-skin` | #e2b98f |
| Gilt highlight (brass plate, chosen ribbon) | `--color-gilt-light` | #fbe3a2 |
| Gilt | `--color-gilt` | #d9a948 |
| Gilt shadow | `--color-gilt-dark` | #6e4a14 |
| Engraved ink on brass and seals | `--color-plate-ink` | #2e1d06 |
| Soft text on the wall (parents, captions) | `--color-text-soft` | #c9b48a |
| Deep shadow (frame, ribbons) | `--color-shadow-deep` | #000000cc |

House colors and hair colors are content, not UI: they live in `src/dynasty/content.js`.

| Fonts | Variable | Value |
|---|---|---|
| UI and body | `--font-ui` | 'EB Garamond', Georgia, serif |
| Titles | `--font-title` | 'Cinzel', Georgia, serif |
| Numbers / debug | `--font-mono` | ui-monospace, monospace |
| Tiny / small / body / heading / name | `--size-tiny` `--size-small` `--size-body` `--size-heading` `--size-name` | 12px / 13px / 17px / 24px / 28px |
| Result / title | `--size-result` `--size-title` | 34px / 44px |
| Small text (option effects, captions) / laptop card title | `--size-text-small` `--size-heading-lg` | 15px / 30px |

Both fonts are bundled (SIL Open Font License, see `CREDITS.md`), so nothing loads from another site.

| Spacing and shape | Variable | Value |
|---|---|---|
| Spacing steps | `--space-1` `--space-2` `--space-3` `--space-4` `--space-5` | 4px / 8px / 12px / 16px / 24px |
| Corner radius | `--radius` `--radius-lg` | 6px / 10px |
| Line width | `--line-width` `--line-width-strong` | 1px / 2px |

| Motion (UI only) | Variable | Value |
|---|---|---|
| Fast (hover, press) | `--dur-fast` | 120ms |
| Medium (bars, windows) | `--dur-medium` | 240ms |
| Easing | `--ease` | cubic-bezier(0.2, 0.8, 0.2, 1) |

**Cards:** `.card`: no box of its own; on a phone a single column (title ribbon over the framed portrait, then the brass name plate, parents, the reveal scroll, the pick ribbon and the options), on a laptop (900px+) two columns (framed portrait left, the rest right, max 1040px). `.portrait-frame`: the real portrait (560px files) inside the gilt frame, glowing in `--gift` (and `--gift2` for a dual), the gift's seal on the bottom rail, "Stand-in portrait" under it. `.option`: a parchment ribbon banner with notched ends, a crimson numeral medallion, label in bold, effect in faded ink; the chosen one turns gilt and glows in the gift's color, the others dim. `.tag`: small crimson pennant. On a 390x844 phone the first option starts on the first screen.
**Character card and family view (A3):** `.sheet`: laid over any screen on the scrim; on a phone a full-screen scrolling sheet, on a laptop a framed panel (max 1040px, 2px gold line) with the portrait column on the left. A sticky bar with Back, Family and Close (`.btn`, 44px). The card: the role on a crimson ribbon over the framed portrait, the brass name plate, a crimson Rating medallion with a gilt ring, then parchment scrolls (Class, Stats, The gift, Traits, Deeds, family, bonds, story). `.who`: a tappable person (small framed portrait, name, age and role) on a faint parchment chip with a gilt-dark line. `.who-info`: the round gilt "i" medallion beside a lineup row or an option. Unrevealed values show "?" in faded ink.
**Texture:** `--texture-grain` (theme.css, after the values): a grayscale paper grain over parchment and ribbons; no hue of its own.
**Panels:** `.panel`: panel color, 1px line, `--radius`, `--space-2` / `--space-3` padding.
**Buttons:** `.btn`: a panel with text; hover turns the border accent. `.btn.primary`: accent fill, dark text, bold, one per screen. Disabled = 55% opacity. Touch targets at least 44px.
**Icons:** `.icon`: outline glyphs, 2px stroke, round caps, drawn in the text color (`currentColor`); no emoji, no filled icons.
**Placeholders:** anything the pitch leaves open (portraits, Spoils, the battle) carries a small "Placeholder" label in faded ink.

## The battle screen

Copied from royal-squad-combat as it scored 4.7. Its look lives in `src/fight/theme.css` and `src/fight/fight.css`; see that repository's `DESIGN.md`. Do not restyle it from here.

## The grid fight
What a fighter can do opens in a small menu beside them (`.g-pop`): dark, gold edge, one lit row with a white bar, the thing to confirm in gold. It must not cover the fighter or a target; on a phone it sits under the board while aiming. When choosing who fights, red is marriage and green is friendship.
`grid.html` wears the battle screen's colors and type unchanged (`src/fight/theme.css`), plus a few of its own in `src/grid/theme.css`: blue squares are where you can go, red is what an enemy can hit, gold is where you start and what is aimed at, green numbers are hits from behind. The board is drawn as pixels from the battle paintings. The acting pair is lit and named, everyone else slightly dark, as in the old fight. On a tall screen the board is turned, so your side is always at the bottom.

On the large maps: a red tent on a gold square is a camp (a flat grey-red heap once broken), a red square with a falling arrow is where someone arrives next turn, a cage on green with a countdown is a captive. The small number at the left of a Health plate is the level. Pale yellow is experience. A level opens a small gold-edged sheet over the fighter. All of it is drawn by the page; nothing was bought.

In the grid era (`grid-era.html`) the fight keeps this look and everything around it keeps the Vesper look; faces from the family stand on the fighters' row while the board keeps the class figures. `src/grid/year/year.css` holds layout only.

## The Vesper look (the start screen and the eight-year era, outside the fight)

Brian, 2026-12-23: "the vesper hall UI yes, for the out of combat aspects". The studio recipe is KellyNToast1 `recipes/interface.md`. It applies while the page has the class `vesper`; the 20-year version keeps the Frame look above.

- **Letters and marks (2026-12-23):** stats and the Rating are letters, D- to S+. Red (`--foe`) with a cross means injured; a gold star marks a parent's strong gene; places a benched fighter can take are outlined in gold.
- **Where it lives:** `src/vesper/theme.css` holds every color and font. It gives new values to the names in the table above and adds a few of its own. `src/vesper/vesper.css` is layout and motion and holds no colors. `src/vesper/stage.js` draws the figures, the instrument, the sweep and the rite.
- **The person is the page.** One large cut-out figure (`public/figures/`), breathing, with the instrument turning behind them. The name is huge italic type over the figure. Everything else is arranged round that.
- **One color owns each screen** (`data-tone` on the page): fire red, frost cyan, storm blue, light gold, violet when no gift is known, grey for a loss.
- **Panels** are dark with a thin gold line and cut corners. **Options** are slanted rows that slide and light up. The main button is a slanted gold plate.
- **Type:** Cormorant Garamond italic for names and options, Cinzel for small engraved labels, Barlow Semi Condensed for reading. Nothing under 13px.
- **Motion:** a new person or screen sweeps in behind a gold edge; the same person's next panel only slides. Reduced motion turns all of it off.
- **Children under 16** are a hooded figure with a lantern (`cloakSvg` in `src/view/portrait.js`), never a stand-in portrait.
- **Phone:** the figure stands above the panel, and the name sits at their chest.

**Rarity (R8).** `--rare`, `--epic` and their deep tones mark how rare a signature or a piece of equipment is, everywhere it is named; common wears the soft text color, and epic also gets a star in text. Equipment icons are one-line drawings in `src/view/gear-view.js`, in the rarity's color on its deep tone. Gold is `--color-gilt` with the coin. A mastered action wears a gilt "Mastered" tag.

## The castle
`castle.html` wears the Vesper look over paintings: one of the whole castle, one for each room and a map, all by the same hand (`art/castle/` has the prompts, with the grid's battlefield as the style reference). Rooms keep the painting visible along the top and the edges; dark panels carry the text. Its few extra colors are in `src/castle/theme.css`. A left edge in green, blue, red or gold says free, away, hurt or training. The same castle painted under siege fades in as the threat rises. The fight keeps the grid fight's look.
