# Credits

Every third-party asset, with source and license.

- Vite (MIT, build tool): https://vite.dev
- Cinzel font by Natanael Gama and the Cinzel Project Authors, SIL Open Font License 1.1, bundled via @fontsource/cinzel: https://github.com/NDISCOVER/Cinzel
- EB Garamond font by Georg Duffner and Octavio Pardo, SIL Open Font License 1.1, bundled via @fontsource/eb-garamond: https://github.com/octaviopardo/EBGaramond12
- Portraits: Brian's own Homecoming ComfyUI renders (refs/portraits, compressed into public/portraits), cleared by him for this prototype on 2026-12-06.
- Gilt portrait frame (`src/assets/frame.webp`): AI-generated with FLUX.1 [dev] via fal.ai on 2026-12-06, background removed; a placeholder for the framed-portrait look. The portraits in `public/portraits/` are 560 px versions of Brian's portraits above.
- Crests, fallback silhouettes and interface: drawn in code (no third-party source).

## The eight-year era (2026-12-23)

Copied from royal-squad-combat, with its credits:
- **Nano Banana 3 Edit** (Google) through **fal** (fal.ai): the class sprites (`public/sprites/`), hit effects (`public/fx/`), enemy cut-in portraits (`public/cutins/`) and the battlefield painting (`public/field/`, from Brian's Presentation Lab), which is also the backdrop of the other screens, recolored in code.
- Warrior sprites, the sound engine (`src/fight/sound.js`) and the sprite tools: Brian's Presentation Lab.
- Sound effects (`public/audio/sfx/`): **ElevenLabs Sound Effects v3** on fal, from the Presentation Lab.
- Music, also from the Presentation Lab: the battle track is **MiniMax Music 2.6**, the setup screen's is **Lyria 3 Pro** (Google; carries a SynthID watermark), both on fal. Terms for selling a game with this music have not been checked.
- Fonts **Barlow**, **Barlow Condensed** and **Barlow Semi Condensed** by Jeremy Tribby, SIL Open Font License 1.1, through Fontsource: https://fontsource.org/fonts/barlow

New here:
- Four battlefields (`public/field/ember, night, hunt, boss.webp`): painted for this game with **Nano Banana 3 Edit** on fal (2026-12-23), from the meadow above as the style reference.
- The large figures `14_00015` and `4_00033` (Maud, Garrick): the source pictures were cropped through the hair; the tops were completed with **Nano Banana 3 Edit** on fal (2026-12-23). The small portraits are untouched.
- The boss's portrait (`public/cutins/boss.webp`): drawn for this game with **Nano Banana 3 Edit** on fal (2026-12-23).
- The hooded children (`public/figures/child-*.webp`): drawn for this game with **Nano Banana 3 Edit** on fal (2026-12-23), one of Brian's portraits as the style reference only, cut out on this machine (`tools/figures/cut.py`).
- Large figures (`public/figures/`): Brian's own portraits (above), cut from their backgrounds on this machine with **@imgly/background-removal-node** 1.4.5 (AGPL-3.0; used as a tool only, not part of the game) and cleaned up with NumPy, SciPy and Pillow.
- Font **Cormorant Garamond** by Christian Thalmann (Catharsis Fonts), SIL Open Font License 1.1, through Fontsource: https://fontsource.org/fonts/cormorant-garamond
- The look outside the fight follows the studio's own Vesper Hall example (KellyNToast1, `recipes/interface.md`).
- The boss: the red Warrior recolored in code. Hooded children, the turning instrument and the drifting embers: drawn in code.
- 31 portraits for the eight-year era (`public/portraits/` and `public/figures/`, names like `fire-f1`): drawn for this game with **Nano Banana 3 Edit** on fal (2026-12-23), Brian's portraits as the style reference; sources in `art/new-*.webp`.
- 17 more (`pharos-01` to `pharos-20`): from Brian's own portrait bank, made on his machine and sent by him (2026-12-23); sources in `refs/portraits/pharos/`. Cut out here with **@imgly/background-removal-node** and `tools/figures/bank.py`.

- The castle's paintings (`public/castle/`): **Nano Banana 3 Edit** on fal. Its room sounds and the sounds of castle life (`public/castle/air/`): **ElevenLabs Sound Effects v3** on fal.
- The six 3D figures of `castle-3d.html` (`public/fight3d/figures/`, sources in `hero/fight3d/`): pictures **Seedream 5.0 Pro**, 3D parts **Tripo H3.5**, both on fal (2026-12-27); joined on this machine with NumPy, SciPy and Pillow (`tools/fight3d/`). 3D pictures drawn with **three.js** 0.186.1 (MIT).
- Eight kinds of attack sound for `castle-3d.html` (`public/fight3d/sound/` bow, arrow, knife, spell, zap, flame, holy, smite): **ElevenLabs Sound Effects v3** on fal (2026-12-27). The other fight sounds come from the lab's Lightfast page, credited there.
- The art direction pictures of `art.html` (`public/art/`, large ones in `hero/art/`, words in `tools/art/`): **GPT Image 2.6 Sunburst** (OpenAI) on fal (2026-12-27).
- The Rogue's painted Finish (`public/fight3d/eyes/`, `public/fight3d/finale/`; words in `tools/art/eyes.py`, `finale.py`): **GPT Image 2.6 Sunburst** (OpenAI) on fal (2026-12-27), Brian's portraits as the reference for the eyes.
- The drawn battlefield of `drawn.html` (`public/paper/`, large sheets in `hero/art/paper/`, words in `tools/art/paper.py`): **GPT Image 2.6 Sunburst** (OpenAI) on fal (2026-12-27), Brian's portrait as the reference for the Rogue; cut apart on this machine with NumPy, SciPy and Pillow.
- The Hunter, the Mage, the in-between drawings and the painted effects of `drawn.html`: **GPT Image 2.6 Sunburst** (OpenAI) on fal (2026-12-27).
- The castle fight as drawings, `castle-3d.html?try=drawn` (`public/drawn/`, large sheets in `hero/art/drawn/`, words in `tools/art/drawn.py`): **GPT Image 2.6 Sunburst** (OpenAI) on fal (2026-12-28); cut apart on this machine with NumPy, SciPy and Pillow. Sounds are those of the 3D fight.
- The runs, side views, the second Rogue and the Priest from behind (`tools/art/move.py`): **GPT Image 2.6 Sunburst** (OpenAI) on fal (2026-12-28), poses from mannequins made on this machine (`tools/art/guide.py`), Brian's portrait as the reference for the second Rogue.
- The same runs and side views for the Knight, Paladin, Hunter, Mage and Priest: **GPT Image 2.6 Sunburst** (OpenAI) on fal (2026-12-28).
- The film test, `castle-3d.html?try=drawn&film` (`public/film/`, clips in `hero/art/film/`): five sides of the Rogue **GPT Image 2.6 Sunburst** (OpenAI), clips **Seedance 2.6 Flash** (ByteDance), tried beside it **Kling 4.0** and **Kling O3**, all on fal (2026-12-29); painted over a 3D dummy made here (`tools/art/puppet/`, three.js), cut out with NumPy, SciPy, Pillow and ffmpeg.
- The attacks from the side for five classes and the second Rogue, and the walks of the Wick and the Warlord: **GPT Image 2.6 Sunburst** (OpenAI) on fal (2026-12-29).
