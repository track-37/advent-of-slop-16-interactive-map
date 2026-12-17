# The Adventure of the Speckled Band — an interactive map

Day 16 of [Advent of AI Slop](https://advent-of-slop.quesma.com): *make your neighborhood into a
cartoon, point-and-click game.* This entry's neighborhood is a **Minecraft village**, drawn
isometrically on one canvas, and its case is Doyle's *The Adventure of the Speckled Band*:
you answer A/B at each turn of the mystery and the village — Holmes, Watson, Helen Stoner,
Dr. Roylott, the baboon — plays the answer out. Wrong answers are setbacks played in
character, then the choice is re-offered; never a dead end. Correct answers feed a journal
that autosaves, so the case can be resumed.

## Playing it

The hub is the interactive map: a plains village with No. 221B, the meeting point with its
bell and wool awning, the farm and the stone manor of Stoke Moran on its hill. House shapes
follow the real generation templates decoded from the client jar's village structure NBT. Click a place marked with a bobbing emerald to walk
there. The story runs in eight beats across five scenes (Baker Lane, the manor lawn, Julia's
room by day and by night, and Dr. Roylott's room at the end), with an all-synth score: the
villager hmm, the low whistle, the adder's hiss, the bell.

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build    # typecheck + build to dist/; must pass before a push
```

## Sources

- **The story.** Arthur Conan Doyle, *The Adventure of the Speckled Band* (1892), public
  domain. Full text pulled from Project Gutenberg eBook
  [#1661](https://www.gutenberg.org/ebooks/1661) (*The Adventures of Sherlock Holmes*) and
  kept beside the game at `research/speckled-band.txt`; every beat, line and clue is checked
  against it (who sleeps where in the plan, the dark lantern, the baboon, the milk saucer).
- **Plot and adaptation cross-check.**
  [Wikipedia: The Adventure of the Speckled Band](https://en.wikipedia.org/wiki/The_Adventure_of_the_Speckled_Band),
  including the snake's canon description (squat diamond-shaped head, puffed neck, yellow
  with brownish speckles) used to draw the band.
- **Minecraft canon.** `research/day16-minecraft-village.md` — village structures per biome,
  villager professions and job-site blocks, golem and cat behaviour, the bell, isometric
  conventions — compiled from minecraft.wiki and neighbours (source index inside the file).
  Things the game actually uses: dirt paths villagers prefer, the cleric's purple, the
  nitwit's green, the golem's vine beard, "Palmer and Pritchard", the bell at volume 24.
- **Textures — (c) Mojang / Microsoft.** The 16×16 block, item and skin PNGs in
  `public/textures/` were extracted from the user's own installed Minecraft client (1.21.11)
  by `tools/extract_mc_textures.py`, which is also the regeneration command. They appear
  here on a non-commercial fan page; the game ships only the copied files. Grey luminance
  textures (grass top, leaves, water) are tinted at runtime the way the game tints them;
  animated sheets are cropped to their first frame.
- **Sounds.** None sampled: everything is oscillators and noise in `src/audio.ts`.
- **Fonts.** System monospace stack; no font files.

## How it was made

- **Agent:** OpenCode. **Model:** Qwen4 35B A3B (Basalt NVFP4).
- **Tokens** (session `ses_d7f6c1927ffeI3b2oKhzH019cv`, as of the round-8 push):
  750,518 in / 449,223 out / 0 reasoning / 70,323,209 cache-read. The village-research
  child session `ses_d7f68f9f7ffevOEDY763qUojmb` adds 412,533 in / 96,522 out /
  9,011,656 cache-read.
- **Shape of it:** one canvas, no runtime dependencies. A 2:1 dimetric voxel renderer
  (`src/iso.ts`) draws every visible cube face with the 16×16 texture tiled per world unit
  (one pattern fill per face), painter-sorted by unit-cube `x+y+z` — integer boxes are
  expanded to unit cubes at build time so the sort is exact; non-full blocks (torch, crop,
  flower, cobweb, bell) are sprite billboards cropped to their model's uv rect. Interiors are
  cutaway rooms; night is a darkness sheet with radial holes punched where the lights are.
  Characters are villager-shaped billboards whose heads are the exact face crop (unibrow,
  nose, no mouth) from the real skins.
  `src/engine.ts` runs the beats; `src/story.ts` holds the script; `src/ui.ts` the dialog,
  the stone-button A/B choices and the cards.
- **Rounds:** 1 metadata · 2 engine + hub map · 3 story engine + Baker Lane and Stoke Moran ·
  4 the night watch, the band, the epilogue · 5 share card and README.

## Repository notes

- `research/` holds the story text and the canon fact sheet; neither is loaded by the page.
- `tools/extract_mc_textures.py` re-copies textures from a local client jar; run it after
  adding a texture name to its `WANTED` map.