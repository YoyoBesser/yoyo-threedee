# Preview page

Code: `adjustable-laptop-stand/src/app.js`, `src/tips.js`, `index.html`. Geometry from `stand.js`, same as CLI, so download = preview.

## Downloads
Inside a claude.ai page: downloads go through its `downloads` capability (`window.claude.use('downloads')`). Served locally: plain link download.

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
