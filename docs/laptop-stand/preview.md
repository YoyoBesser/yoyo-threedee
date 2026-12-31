# Preview page

Code: `adjustable-laptop-stand/src/app.js`, `src/tips.js`, `index.html`. Geometry from `stand.js`, same as CLI, so download = preview.

## Downloads
Inside a claude.ai page: downloads go through its `downloads` capability (`window.claude.use('downloads')`). Served locally: plain link download.

## Tooltips
- Each size slider has a "?" button (`button.info`, `data-tip` = `TIPS` key). One shared `#tip` element, placed beside the panel (phones: above the button).
- Hover or focus shows; tap toggles; Escape, scroll, resize hide. Click doesn't move the slider.
- Drawings: inline SVG, part the slider changes in orange. Side view looks along the laptops' long edge. `peg(face, dir)`: `face` = x of laptop-facing side, `dir` -1 = buttress left, +1 = right. `FLOOR` = y of base top.
