# Adjustable Laptop Stand Maker

A vertical stand for several laptops side by side. Pick the laptops, how much
room each slot has and how far apart they stand, preview it in the browser with
placeholder laptops, and download an STL for the printer.

Remix of [Adjustable laptop stand](https://www.printables.com/model/986699-adjustable-laptop-stand)
by **windy (Chen Ma)**, CC BY-NC-SA 4.0 (see [LICENSE.md](LICENSE.md)). The
original's sliding, screwed-down supports are replaced by pegs fused to the
base at the spacing you choose, so it prints as one piece with no screws.

![](stl/preview.png)

## Use it

Online: https://yonatan.besser.dev/yoyo-threedee/adjustable-laptop-stand/ ([docs](https://yonatan.besser.dev/yoyo-threedee/docs/adjustable-laptop-stand/))

Or locally:

```sh
npm install
npm start          # opens the preview at http://localhost:5173
```

Or straight to an STL:

```sh
node cli.mjs --laptops x1c13,mbp14,mbp14 --clearance 4 --gap 12 --out stl/
node cli.mjs --laptops mbp14,custom:21.5 --out stl/my-stand.stl
node cli.mjs --help
```

## Settings

| Setting | Default | What it does |
|---|---|---|
| `laptops` | `x1c13,mbp14,mbp14` | One slot per laptop: a preset key (`node cli.mjs --help` lists them, see [laptops.md](../docs/adjustable-laptop-stand/laptops.md#presets)) or `custom:THICKNESS` |
| `clearance` | 4 mm | Extra room in each slot beyond the laptop's thickness |
| `gap` | 12 mm | Space between laptops: the dead space between the foot of one laptop's back peg and the next laptop's front peg (each laptop has its own pair of identical pegs) |
| `pegHeight` | 82 mm | Peg height above the base, as the original |
| `baseWidth` | 180 mm | Base width along the laptops' long side, as the original |
| `trackDepth` | 2 mm | Depth of the recessed track each row of pegs stands in, like the original's slot track (0 for none) |
| `minBaseLength` | 120 mm | Base is never shallower than the original, so it doesn't tip |

Every other number in `DEFAULTS` in [src/stand.js](src/stand.js) can be passed
the same way (`--wall 5`, `--rib 20`, …).

Laptop thicknesses come from the makers' specs (thickest point):
ThinkPad X1 Carbon Gen 13 17.95 mm, MacBook Pro 14" M4 15.5 mm,
MacBook Pro 16" M4 16.8 mm. Older X1 Carbon generations differ a little; use
`custom:` if yours is thicker.

## Tests

```sh
npx playwright install chromium   # once, for the page tests
npm test
```

The tests check the geometry (valid solid, fits the bed, slot widths, the
space between peg pairs, peg height, the tracks), the command line, and that
the page builds the stand and shows every slider's help. CI runs them through
Dagger: `dagger check` at the repo root runs them the same way locally.

## Files

- `src/stand.js` builds the solid with [manifold-3d](https://github.com/elalish/manifold), shared by the page and the CLI
- `src/laptops.js` laptop presets
- `src/app.js`, `index.html` the three.js preview page
- `src/tips.js` the help tooltips (picture and plain-words text) for each size slider
- `test/` geometry, CLI and preview-page tests
- `serve.mjs` the local server behind `npm start` (no dependencies)
- `stl/` ready-made STLs
- `original/` windy's original files, for reference

## Printing (Bambu P2S)

Prints flat on the bed as it comes, pegs up, no supports. The default
three-laptop stand is 180 × 217 × 90 mm, well inside the P2S's 256 mm bed.
PLA or PETG, 3 walls and 15–20% infill are plenty for laptops. Felt pads under
the base stop it sliding on a desk.

Not test-printed yet: print the default and check the slot fit before printing
other sizes.
