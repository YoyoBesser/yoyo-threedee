# Adjustable Laptop Stand Maker

A planning tool for a vertical stand that holds several laptops side by side.
Pick the laptops, how much room each slot has and how far apart they stand, and
preview them in the browser. It makes a base long enough for that setup, and
tells you how many pegs to print: 4 per laptop.

Remix of [Adjustable laptop stand](https://www.printables.com/model/986699-adjustable-laptop-stand)
by **windy (Chen Ma)**, CC BY-NC-SA 4.0 (see [LICENSE.md](LICENSE.md)). The
original base holds one laptop. This one copies its slots and grows as long as
your laptops need. The pegs are windy's, unchanged, screwed into the slots like
the original, so pegs you already printed fit.

![](stl/preview.png)

## Use it

Online: https://yonatan.besser.dev/yoyo-threedee/adjustable-laptop-stand/ ([docs](https://yonatan.besser.dev/yoyo-threedee/docs/adjustable-laptop-stand/))

Or locally:

```sh
npm install
npm start          # opens the preview at http://localhost:5173
```

Or straight to the STLs (base, plus a copy of the peg next to it):

```sh
node cli.mjs --laptops x1c13,mbp14,mbp14 --clearance 4 --gap 5 --out stl/
node cli.mjs --laptops mbp14,custom:21.5 --out stl/my-base.stl
node cli.mjs --help
```

## Settings

| Setting | Default | What it does |
|---|---|---|
| `laptops` | `x1c13,mbp14,mbp14` | One slot per laptop: a preset key (`node cli.mjs --help` lists them, see [laptops.md](../docs/adjustable-laptop-stand/laptops.md#presets)) or `custom:THICKNESS` |
| `clearance` | 4 mm | Extra room in each slot beyond the laptop's thickness |
| `gap` | 5 mm | Space between laptops: the dead space between the foot of one laptop's back peg and the next laptop's front peg |
| `slotTravel` | 5 mm | How far each slot runs past the outermost screws, to fine-tune the pegs |
| `baseWidth` | 180 mm | Base width along the laptops' long side, as the original |
| `minBaseLength` | 120 mm | Base is never shorter than the original, so it doesn't tip |

Every other number in `DEFAULTS` in [src/stand.js](src/stand.js) can be passed
the same way (`--lipHeight 4`, …). The slot profile and peg size are fixed to
windy's, so old pegs keep fitting.

Laptop thicknesses come from the makers' specs (thickest point):
ThinkPad X1 Carbon Gen 13 17.95 mm, MacBook Pro 14" M4 15.5 mm,
MacBook Pro 16" M4 16.8 mm. Older X1 Carbon generations differ a little; use
`custom:` if yours is thicker.

## Tests

```sh
npx playwright install chromium   # once, for the page tests
npm test
```

The tests check the geometry (valid solid, fits the bed, a one-laptop base
matches windy's base, the slot profile, every screw inside its slot, slot
widths, the space between peg pairs), the command line, and that the page
builds the base, shows every slider's help and downloads both STLs. CI runs them through
Dagger: `dagger check` at the repo root runs them the same way locally.

## Files

- `src/stand.js` builds the base with [manifold-3d](https://github.com/elalish/manifold), shared by the page and the CLI
- `src/laptops.js` laptop presets
- `src/app.js`, `index.html` the three.js preview page
- `src/tips.js` the help tooltips (picture and plain-words text) for each size slider
- `test/` geometry, CLI and preview-page tests
- `serve.mjs` the local server behind `npm start` (no dependencies)
- `stl/` ready-made base for the default laptops, and the peg
- `original/` windy's original files; `supportx4.stl` is the peg

## Printing (Bambu P2S)

Print 1 base and 4 pegs per laptop. Both print flat as they come, no supports.
The default three-laptop base is 180 × 250 × 11 mm, inside the P2S's 256 mm bed.
With 28 mm deep peg feet, three laptops fit the bed only with a small gap: the
page says when a setup is too long. Each peg needs an M5×10 screw and an M5 nut.
PLA or PETG, 3 walls and 15–20% infill are plenty. Felt pads under the base stop
it sliding on a desk.
