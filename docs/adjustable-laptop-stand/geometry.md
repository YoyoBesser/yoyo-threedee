# Laptop stand geometry

Code: `adjustable-laptop-stand/src/stand.js`.

## Remix
Remix of "Adjustable laptop stand", windy (Chen Ma), Printables 986699, CC BY-NC-SA 4.0. The page makes only the base, as long as the chosen laptops need. The pegs are windy's file, unchanged (`original/supportx4.stl`), each fixed in a slot with an M5×10 screw and M5 nut, like the original. Pegs printed for the original fit.

## Axes
X = along laptops' long side. Y = laptops side by side. Z = up. Base centred on X/Y, sits on Z = 0. mm.

## Peg pairs
Each laptop has 4 pegs: a facing pair on each of the two slots, buttresses pointing away from the laptop. Slot = laptop thickness + `clearance`. Dead space (`gap`) between neighbouring pairs' feet. Pieces to print: 1 base + `pegCount` (4 × laptops) pegs.

## Original peg
Measured from `original/supportx4.stl` (one peg, lying flat as printed): `PEG` in `stand.js`.
- 30 mm wide at the foot, 80 mm tall above the base, foot 28 mm deep (laptop face to buttress end).
- 5.6 mm wide, 2 mm key under the foot (`keyDrop`), runs the foot's depth, sits in the slot channel.
- Ø5.4 screw hole 15.5 mm behind the laptop face (`screw`), under an 11 mm pocket for the screw head.
- A test checks `PEG` against the file.

## Slots
Copied from `original/base.stl` (`SLOT` in `stand.js`):
- Two slots along Y, 114 mm apart (`slotX` 57).
- 6 mm wide through-slot, bottom 3.5 mm. 8.4 mm wide channel above it, up to the top (8 mm).
- Slot runs `slotTravel` past the outermost screws, each end, for fine adjustment.
- Base end wall: 8.8 mm beyond the channel's rounded end, as the original. So base length = 2 × (outermost screw + `slotTravel` + 13), never under `minBaseLength` 120. At 120 the slot ends at ±47, like the original.
- A test checks a one-laptop base against `original/base.stl`: same 180 × 120 × 11 mm, volume within 0.5% (the original adds engraved text and a 0.2 mm bottom chamfer).

## Base
8 mm plate, corners `cornerRadius` 10. A 3 mm lip (`lipHeight`) along each long edge, inner face sloped like the original's: 17.7 mm wide at the plate, 14.6 at the top. Lip profiles are extruded along Y and clipped to the rounded outline. Mirrored profile is reversed so both wind counter-clockwise; a clockwise one comes out empty.

## Wasm memory
manifold-3d objects are wasm memory. Every intermediate goes through `t()` into `tmp` and is freed after the build, so rebuilding on each slider move doesn't leak.
