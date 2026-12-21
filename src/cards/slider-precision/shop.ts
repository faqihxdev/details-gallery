export interface Product {
  name: string;
  price: number;
}

/** Twelve pairs of headphones: most cost under $200, and one costs $4,800, as in a real shop. */
export const PRODUCTS: readonly Product[] = [
  { name: 'Wired', price: 15 },
  { name: 'Kids', price: 24 },
  { name: 'Sport', price: 35 },
  { name: 'Clip-on', price: 49 },
  { name: 'Wireless', price: 59 },
  { name: 'On-ear', price: 72 },
  { name: 'Gaming', price: 85 },
  { name: 'Open-ear', price: 95 },
  { name: 'Quiet', price: 129 },
  { name: 'Over-ear', price: 179 },
  { name: 'Studio', price: 449 },
  { name: 'Reference', price: 4800 },
];

export const MAX = 5000;

/** What the visitor is asked to find: everything under this price, and nothing over it. */
export const GOAL = 100;

/** The Without slider: a linear track from $0 to $5,000 in steps of $10, as many shops build it. */
export const LINEAR_STEP = 10;

/**
 * The With slider's stops. Each stop takes the same width of track, so the track is spaced by
 * where the prices are: $5 steps up to $200, where ten of the twelve sit, then wider ones.
 */
export const STOPS: readonly number[] = [
  ...range(0, 200, 5),
  ...range(225, 500, 25),
  ...range(600, 1000, 100),
  ...range(1500, MAX, 500),
];

function range(from: number, to: number, by: number): number[] {
  return Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);
}

/** The stop nearest a price, so a typed $333 puts the thumb where $325 sits. */
export function nearestStop(price: number): number {
  let best = 0;
  for (let i = 1; i < STOPS.length; i++) {
    if (Math.abs(STOPS[i] - price) < Math.abs(STOPS[best] - price)) best = i;
  }
  return best;
}

/** Where a price sits along the With track, from 0 to 1, between the stops either side of it. */
export function positionOf(price: number): number {
  const last = STOPS.length - 1;
  if (price >= MAX) return 1;
  const i = STOPS.findIndex((stop) => stop > price);
  if (i <= 0) return 0;
  const lo = STOPS[i - 1];
  const hi = STOPS[i];
  return (i - 1 + (price - lo) / (hi - lo)) / last;
}

export const dollars = (n: number): string => `$${n.toLocaleString('en-US')}`;

export const matching = (max: number): Product[] => PRODUCTS.filter((product) => product.price <= max);

export const UNDER_GOAL = PRODUCTS.filter((product) => product.price < GOAL).length;

export const pairs = (n: number): string => `${n} ${n === 1 ? 'pair' : 'pairs'}`;
