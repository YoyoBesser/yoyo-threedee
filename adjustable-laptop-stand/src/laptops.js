// Placeholder laptops for the preview and their thickness for slot sizing.
// Sizes are the makers' published specs, in mm (checked Dec 2026):
//  - MacBook Pro 14/16 (M4, 2024): Apple support pages 121552 / 121554
//  - ThinkPad X1 Carbon Gen 13: Lenovo PSREF spec sheet (thickest point;
//    WUXGA model 17.95 mm, OLED model 16.95 mm)
// width = long side (lies along the stand), depth = front-to-back (stands up).
export const LAPTOPS = {
  x1c13: { name: 'ThinkPad X1 Carbon Gen 13', thickness: 17.95, width: 312.8, depth: 214.75, color: 0x2b2b2e },
  mbp14: { name: 'MacBook Pro 14" (M4)', thickness: 15.5, width: 312.6, depth: 221.2, color: 0xc9cbd0 },
  mbp16: { name: 'MacBook Pro 16" (M4)', thickness: 16.8, width: 355.7, depth: 248.1, color: 0xc9cbd0 },
  custom: { name: 'Custom', thickness: 18, width: 310, depth: 215, color: 0x7d8fb3 },
};

export const DEFAULT_LAPTOPS = ['x1c13', 'mbp14', 'mbp14'];

// Resolve a slot entry: a preset key, or {key, thickness} for custom sizes.
export function resolveLaptop(entry) {
  if (typeof entry === 'string') {
    const p = LAPTOPS[entry];
    if (!p) throw new Error(`Unknown laptop "${entry}". Known: ${Object.keys(LAPTOPS).join(', ')}`);
    return { key: entry, ...p };
  }
  const base = LAPTOPS[entry.key] || LAPTOPS.custom;
  return { ...base, key: entry.key || 'custom', ...entry };
}
