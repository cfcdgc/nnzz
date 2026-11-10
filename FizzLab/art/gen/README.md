# Painted art (10 Nov 2026)

The symbols, background, slot frame, logo, Lab Notes clipboard, Hidden Lab door, Fizz Rail housing, win plank and
effect sprites are painted with an image model (`openai/gpt-image-2.5-sunburst` through OpenRouter), all from one
style target so they match the scientist character.

- `src/style-target.png`: the full-screen mock every other image used as its style reference.
- `src/*.png`: the generated sheets, as they came out. `prompts.json` has the prompt and reference of each.
- `build.py`: cuts, fits and writes them to `game/assets` (`python art/gen/build.py [symbols|bg|frame|logo|props|top|fx]`).
  It prints the `#frame::before` box that puts the frame opening on the grid.
- `cut.py`: sheet splitter, 9-slice and helpers.

Live text (Lab Notes, rail, plank, door sign, orb numbers) stays HTML/SVG on top of the art, so translations work.
Still from the Blender pipeline (`art/blender`): multiplier dial, intro jars, medal, bonus flask, coins.
