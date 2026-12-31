// Maker specs, mm. Sources + field meaning: docs/adjustable-laptop-stand/laptops.md#sources
const TP = 0x2b2b2e, SILVER = 0xb8bcc2, MAC = 0xc9cbd0;
const AIR13 = { group: 'Apple', thickness: 11.3, width: 304.1, depth: 215, color: MAC };
const AIR15 = { group: 'Apple', thickness: 11.5, width: 340.4, depth: 237.6, color: MAC };
const PRO14 = { group: 'Apple', thickness: 15.5, width: 312.6, depth: 221.2, color: MAC };
const PRO16 = { group: 'Apple', thickness: 16.8, width: 355.7, depth: 248.1, color: MAC };

export const LAPTOPS = {
  x1c13: { name: 'ThinkPad X1 Carbon Gen 13', group: 'Lenovo', thickness: 17.95, width: 312.8, depth: 214.75, color: TP },
  t14g6: { name: 'ThinkPad T14 Gen 6', group: 'Lenovo', thickness: 21.95, width: 315.9, depth: 223.7, color: TP },
  t14sg6: { name: 'ThinkPad T14s Gen 6', group: 'Lenovo', thickness: 19.75, width: 313.6, depth: 219.4, color: TP },
  e14g7: { name: 'ThinkPad E14 Gen 7', group: 'Lenovo', thickness: 20.5, width: 313, depth: 220.3, color: TP },
  lat7450: { name: 'Latitude 7450', group: 'Dell', thickness: 18.21, width: 313, depth: 222.8, color: SILVER },
  lat5450: { name: 'Latitude 5450', group: 'Dell', thickness: 21.04, width: 321.35, depth: 212, color: SILVER },
  xps9350: { name: 'XPS 13 9350', group: 'Dell', thickness: 15.3, width: 295.3, depth: 199.1, color: SILVER },
  eb840g11: { name: 'EliteBook 840 G11', group: 'HP', thickness: 19.2, width: 315.6, depth: 224.4, color: SILVER },
  eb8g1i14: { name: 'EliteBook 8 G1i 14"', group: 'HP', thickness: 18.95, width: 315.6, depth: 222, color: SILVER },
  surf7_13: { name: 'Surface Laptop 13.8" (7th Edition)', group: 'Microsoft', thickness: 17.8, width: 301, depth: 220, color: 0xd6d6d6 },
  mba13m3: { name: 'MacBook Air 13" (M3)', ...AIR13 },
  mba15m3: { name: 'MacBook Air 15" (M3)', ...AIR15 },
  mba13m4: { name: 'MacBook Air 13" (M4)', ...AIR13 },
  mba15m4: { name: 'MacBook Air 15" (M4)', ...AIR15 },
  mba13m5: { name: 'MacBook Air 13" (M5)', ...AIR13 },
  mba15m5: { name: 'MacBook Air 15" (M5)', ...AIR15 },
  mbp14m3: { name: 'MacBook Pro 14" (M3)', ...PRO14 },
  mbp14m3pro: { name: 'MacBook Pro 14" (M3 Pro/Max)', ...PRO14 },
  mbp16m3pro: { name: 'MacBook Pro 16" (M3 Pro/Max)', ...PRO16 },
  mbp14: { name: 'MacBook Pro 14" (M4)', ...PRO14 },
  mbp14m4pro: { name: 'MacBook Pro 14" (M4 Pro/Max)', ...PRO14 },
  mbp16: { name: 'MacBook Pro 16" (M4 Pro/Max)', ...PRO16 },
  mbp14m5: { name: 'MacBook Pro 14" (M5)', ...PRO14 },
  mbp14m5pro: { name: 'MacBook Pro 14" (M5 Pro/Max)', ...PRO14 },
  mbp16m5pro: { name: 'MacBook Pro 16" (M5 Pro/Max)', ...PRO16 },
  custom: { name: 'Custom', thickness: 18, width: 310, depth: 215, color: 0x7d8fb3 },
};

export const DEFAULT_LAPTOPS = ['x1c13', 'mbp14', 'mbp14'];

// Search: every query word in name, maker or key. Current pick and custom always kept.
export function matchingLaptops(query, current) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return Object.entries(LAPTOPS).filter(([k, v]) => k === current || k === 'custom' ||
    words.every((w) => `${v.name} ${v.group || ''} ${k}`.toLowerCase().includes(w)));
}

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
