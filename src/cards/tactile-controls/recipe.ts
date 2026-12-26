export type Feel = 'calm' | 'lively';

export const DISH = 'Lemon pasta';

export const STEPS = [
  'Boil a pot of salted water.',
  'Cook the pasta for 9 minutes.',
  'Zest and juice two lemons.',
  'Melt the butter with the zest.',
  'Toss it all with the juice.',
  'Grate some parmesan on top.',
];

export const time = (ms: number): string => (ms < 1000 ? `${Math.round(ms)}\u00a0ms` : `${(ms / 1000).toFixed(1)}\u00a0s`);
