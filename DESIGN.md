# Design language: Royal Squad

How every UI screen looks. **Build every screen from this file and `src/theme.css`; change the look there, never per screen.** The values below are the same ones as in `src/theme.css` (`npm run check` fails if they differ).

**Reference:** no images in `refs/`, so this is a proposal for your look score *(my call)*: medieval fantasy with heraldic accents, readable on a phone. Cards are parchment sheets laid on a dark night-ink table; titles in an engraved capital face (Cinzel), body text in a book face (EB Garamond); heraldry shows as a crimson banner on each card title and a house shield; gold lines frame everything. Hair color on the portrait is the gift's color (from the pitch: Fire red, Frost white, Storm blue, Light gold), so the reveal reads at a glance.

| Colors | Variable | Hex |
|---|---|---|
| Background (the table) | `--color-bg` | #17141f |
| Background glow (start screen) | `--color-bg-glow` | #3a2c4a |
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
| Heraldic crimson (title banner, bonus tags) | `--color-heraldic` | #8e1f2b |
| Heraldic blue (second tincture) | `--color-heraldic-2` | #1f3c6e |
| Portrait skin (placeholder silhouettes) | `--color-skin` | #e2b98f |

House colors and hair colors are content, not UI: they live in `src/dynasty/content.js`.

| Fonts | Variable | Value |
|---|---|---|
| UI and body | `--font-ui` | 'EB Garamond', Georgia, serif |
| Titles | `--font-title` | 'Cinzel', Georgia, serif |
| Numbers / debug | `--font-mono` | ui-monospace, monospace |
| Small / body / heading | `--size-small` `--size-body` `--size-heading` | 13px / 17px / 24px |
| Result / title | `--size-result` `--size-title` | 34px / 44px |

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

**Cards:** `.card`: parchment, gold double frame, `--radius-lg`; a crimson banner holds the card's title in Cinzel; the subject (portrait, name, age, house shield) sits under it; the reveal in a framed box; the options as parchment buttons with an ink border, effect in faded ink, bonus tags as small crimson pennants. Max width 520px; on a phone it fills the width with 12px margins.
**Panels:** `.panel`: panel color, 1px line, `--radius`, `--space-2` / `--space-3` padding.
**Buttons:** `.btn`: a panel with text; hover turns the border accent. `.btn.primary`: accent fill, dark text, bold, one per screen. Disabled = 55% opacity. Touch targets at least 44px.
**Icons:** `.icon`: outline glyphs, 2px stroke, round caps, drawn in the text color (`currentColor`); no emoji, no filled icons.
**Placeholders:** anything the pitch leaves open (portraits, Spoils, the battle) carries a small "Placeholder" label in faded ink.
