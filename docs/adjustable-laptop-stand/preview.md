# Preview page

Code: `adjustable-laptop-stand/src/app.js`, `src/tips.js`, `index.html`. Base geometry from `stand.js`, same as CLI, so the base download = preview.

## Downloads
- **Download base STL**: the base built for this setup. **Download peg STL**: windy's peg file, unchanged, saved as `laptop-stand-peg.stl`.
- `#printnote` above the buttons: "Print 1 base and N pegs", N = 4 × laptops, plus the screws and nuts.
- Inside a claude.ai page: downloads go through its `downloads` capability (`window.claude.use('downloads')`). Served locally: plain link download.

## Pegs
- The page fetches `original/supportx4.stl` once (`PEG.file`), for both the preview and the peg download. The build waits for it and the geometry engine.
- Loaded as printed: x across, y up the peg (key at the bottom), z back from the laptop face. Translated so the foot is at y = 0.
- Placed with a matrix: X = −dir·x + slot X, Y = face + dir·z, Z = y + base top. The −dir on X keeps the determinant +1 (no inside-out mesh); the peg is symmetric across x, so it looks the same.
- All pegs share one geometry. Rebuild clears `pegGroup` without disposing it.

## Tooltips
- Each size slider has a "?" button (`button.info`, `data-tip` = `TIPS` key). One shared `#tip` element, placed beside the panel (phones: above the button).
- Hover or focus shows; tap toggles; Escape, scroll, resize hide. Click doesn't move the slider.
- Drawings: inline SVG, part the slider changes in orange. Side view looks along the laptops' long edge. `peg(face, dir)`: `face` = x of laptop-facing side, `dir` -1 = buttress left, +1 = right. `FLOOR` = y of base top.

## Laptop picker
- Each slot: search box (`input.search`) above a native `<select>`, options grouped by maker (`<optgroup>` from `group`).
- Typing refilters that slot's options with `matchingLaptops(query, current)` in `laptops.js`: every word must appear in name, maker or key. Current pick and "Custom" always stay, so the select never empties or jumps.
- Picking an option sets the slot; search alone changes nothing.

## Easter egg
`#egg` in `index.html`: faint smiley (icon opacity .22; tooltip stays opaque) bottom right of the 3D view. Hover or keyboard focus shows a tooltip with a link to https://x.com/sbesser. The `::after` strip bridges the gap so the pointer can reach the link. Pure CSS.
