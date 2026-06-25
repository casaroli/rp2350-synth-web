/**
 * Factory-bank category layout. The 128 presets are stored in fixed category
 * blocks (see rp2350-synth/src/data/presets.rs). Counts sum to 128.
 */
export interface Category {
  name: string;
  start: number;
  count: number;
}

export const CATEGORIES: Category[] = [
  { name: 'Bass', start: 0, count: 18 },
  { name: 'Leads', start: 18, count: 18 },
  { name: 'Pads', start: 36, count: 18 },
  { name: 'Keys & Organs', start: 54, count: 14 },
  { name: 'Plucks', start: 68, count: 10 },
  { name: 'Brass & Strings', start: 78, count: 12 },
  { name: 'Bells & Mallets', start: 90, count: 10 },
  { name: 'Arps & Sequences', start: 100, count: 8 },
  { name: 'Drones & Atmospheres', start: 108, count: 10 },
  { name: 'Sound FX & Risers', start: 118, count: 6 },
  { name: 'Percussion & Drums', start: 124, count: 4 },
];

/** Category name for a given preset index. */
export function categoryFor(index: number): string {
  for (const c of CATEGORIES) {
    if (index >= c.start && index < c.start + c.count) return c.name;
  }
  return 'Other';
}
