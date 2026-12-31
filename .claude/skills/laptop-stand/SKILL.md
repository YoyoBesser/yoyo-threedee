---
name: laptop-stand
description: Open the parametric laptop stand maker (three.js preview where you pick the number of laptops, which models, room per slot and space between them) and make STL files from it. Use when asked to design, preview, resize or print the laptop stand, or to make a stand for a different set of laptops.
---

# Adjustable Laptop Stand Maker

The project is in `adjustable-laptop-stand/` at the repo root.

## Open the preview page

1. `cd adjustable-laptop-stand`
2. If `node_modules/` is missing, run `npm install` (installs `three` and `manifold-3d`, the only two dependencies in its package.json).
3. Run `npm start` in the background. It serves the page at http://localhost:5173 (or the next free port, printed on start) and opens it in the default browser. Pass `-- --no-open` to skip opening.
4. Tell the user the page is open, and that they can pick laptops, the room in each slot and the space between laptops, then press **Download STL**.

The page keeps its settings in the URL hash, so a setup can be bookmarked or shared, e.g.
`http://localhost:5173/#l=x1c13,mbp14,mbp14&clearance=4&gap=12`.

## Make an STL without the page

```sh
cd adjustable-laptop-stand
node cli.mjs --laptops x1c13,mbp14,mbp14 --clearance 4 --gap 12 --out stl/
```

- Laptop presets: keys in `LAPTOPS` in `src/laptops.js` (`node cli.mjs --help` lists them): 10 business laptops (Lenovo, Dell, HP, Microsoft) and every M3/M4/M5 MacBook Air and Pro, e.g. `x1c13`, `t14g6`, `mba13m5`, `mbp14m5pro`. Any other laptop: `custom:THICKNESS` in mm.
- Every number in `DEFAULTS` in `src/stand.js` is an option (`--pegHeight 90`, `--baseWidth 200`).
- The command prints the file name, slot widths, size and whether it fits the Bambu P2S bed (256 mm). If it doesn't fit, say so and suggest fewer laptops or a smaller gap.

## Add a laptop preset

Add it to `LAPTOPS` in `src/laptops.js` with thickness (thickest point), width and depth in mm from the maker's spec page, and note the source in the comment above.

## License

This is a remix of windy (Chen Ma)'s Printables model 986699, CC BY-NC-SA 4.0. Keep the credit in the README and page, and don't use it commercially.
