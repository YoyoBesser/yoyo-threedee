# Laptop stand geometry

Code: `adjustable-laptop-stand/src/stand.js`.

## Remix
Remix of "Adjustable laptop stand", windy (Chen Ma), Printables 986699, CC BY-NC-SA 4.0. Base footprint, peg height, peg taper follow the original. Pegs fixed in place for the chosen laptops, not sliding on M5 screws.

## Axes
X = along laptops' long side. Y = laptops side by side. Z = up. Base centred on X/Y, sits on Z = 0. mm.

## Peg pairs
Each laptop between its own pair of identical pegs, one mirrored. Dead space (`gap`) between neighbouring pairs' feet. Slot = laptop thickness + `clearance`.

## Peg profile
- Side profile drawn in (u, z): u = distance from laptop-facing side. Flat plate (`wall`) + sloped buttress (`rib`, up to `ribHeight` × peg height). Chamfer `leadIn` on top so laptops slide in.
- Profile extruded along world X with warp (u, z, w) → (w, u, z).
- Front view taper: `pegWidthBottom` 30 → `pegWidthTop` 16 mm, top corners rounded. Sketch extruded along Z then rotated so sketch Y = world Z; pegs are intersected with it.

## Base
Rounded plate, stepped top edge like the original, small bottom chamfer against elephant's foot.

## Tracks
Each peg row stands in a recessed track (`trackDepth`), `trackSide` beyond peg feet on each side and at ends. Pegs reach the track floor + 1 mm into it so the union is one solid. `trackDepth` 0 = flat base.

## Wasm memory
manifold-3d objects are wasm memory. Every intermediate goes through `t()` into `tmp` and is freed after the build, so rebuilding on each slider move doesn't leak.
