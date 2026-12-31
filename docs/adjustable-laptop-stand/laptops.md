# Laptop presets

Code: `adjustable-laptop-stand/src/laptops.js`. Thickness sizes the slot; width/depth only size preview placeholders.

## Sizes
- `thickness`: thickest point. Several configs → the thickest one (e.g. WWAN, plastic bottom), so every config fits.
- `width`: long side, lies along the stand. `depth`: front to back, stands up.
- `group`: maker, for the picker's groups and search.

## Presets
- Business (10): ThinkPad X1 Carbon Gen 13, T14 Gen 6, T14s Gen 6, E14 Gen 7; Dell Latitude 7450, Latitude 5450, XPS 13 9350; HP EliteBook 840 G11, EliteBook 8 G1i 14"; Surface Laptop 13.8" (7th Edition). Picked from 2026 business-laptop roundups (no public sales ranking).
- Apple: MacBook Air 13"/15" and MacBook Pro 14" (base chip, Pro/Max) and 16" (Pro/Max), for M3, M4, M5. Each size keeps one body across M3–M5, so presets share `AIR13`, `AIR15`, `PRO14`, `PRO16`.
- Old keys `x1c13`, `mbp14` (M4), `mbp16` (M4 Pro/Max) kept so saved links work.

## Sources
Makers' published specs, mm, checked Dec 2026:
- ThinkPad X1 Carbon Gen 13: Lenovo PSREF. Thickest point: WUXGA 17.95 mm, OLED 16.95 mm.
- ThinkPad T14 Gen 6 (Intel/AMD): PSREF, 315.9 × 223.7 × 21.8 max, 21.95 max with WWAN.
- ThinkPad T14s Gen 6 (Intel/AMD): PSREF, 313.6 × 219.4 × 19.75 max (Snapdragon: 16.9).
- ThinkPad E14 Gen 7: PSREF, 313 × 220.3 × 19.7 max (aluminium bottom), 20.5 max (PC-ABS bottom).
- Dell Latitude 7450: Dell spec page / system guide, 313 × 222.8 × 18.21 (rear; Ultralight 17.95).
- Dell Latitude 5450: owner's manual, 321.35 × 212 × 21.04 (rear).
- Dell XPS 13 9350: owner's manual, 295.3 × 199.1 × 15.3 (FHD+/QHD+; OLED 14.8).
- HP EliteBook 840 G11: maintenance and service guide / QuickSpecs, 315.6 × 224.4 × 19.2 max.
- HP EliteBook 8 G1i 14": product brief, 315.6 × 222 × 18.95 max.
- Surface Laptop 13.8" (7th Edition): Microsoft tech specs, 301 × 220 × 17.5 (Wi-Fi), 17.8 (5G).
- MacBook Air 13" M3/M4/M5: Apple support 118551 / 122209 / 126320, 304.1 × 215 × 11.3.
- MacBook Air 15" M3/M4/M5: Apple support 118552 / 122210 / 126321, 340.4 × 237.6 × 11.5.
- MacBook Pro 14" M3, M3 Pro/Max, M4, M5, M5 Pro/Max: Apple support 117735 / 117736 / 121552 / 125405 / 126318, 312.6 × 221.2 × 15.5.
- MacBook Pro 16" M3 Pro/Max, M4 Pro/Max, M5 Pro/Max: Apple support 117737 / 121554, apple.com/macbook-pro/specs, 355.7 × 248.1 × 16.8.
