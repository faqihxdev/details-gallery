import type { ExhibitCategory, ExhibitMeta } from './types';

export type HoloFinish = 'rainbow' | 'diamond' | 'cosmos' | 'beam' | 'silk' | 'shards';

export interface CardPalette {
  /** Base card color */
  c: string;
  /** Top bevel / specular highlight */
  hi: string;
  /** Lower shade / depth edge */
  lo: string;
  /** High-contrast accent for buttons & traces */
  k: string;
}

export interface CardTheme extends CardPalette {
  holo: HoloFinish;
}

export const CATEGORIES: readonly ExhibitCategory[] = [
  'Navigation',
  'Feedback',
  'Controls',
  'Motion',
  'Actions',
  'Forms',
];

/**
 * Category-to-holo mapping so every category has a distinct foil texture
 * and future exhibits (#10–50+) automatically inherit a matching finish.
 */
export const CATEGORY_HOLO: Record<ExhibitCategory, HoloFinish> = {
  Navigation: 'rainbow', // Binder V1 prismatic rainbow foil sweep + micro-grooves
  Motion: 'diamond',     // Playmat V2 faceted diamond prism sparkle
  Feedback: 'cosmos',    // Twinkling starlight / cosmos dot foil
  Controls: 'beam',      // Vertical laser diffraction pinstripe beam
  Actions: 'silk',       // Diagonal brushed silver-opal silk etch
  Forms: 'shards',       // Cracked-ice crystal shard refraction
};

const CATEGORY_DEFAULT_PALETTE: Record<ExhibitCategory, CardPalette> = {
  Navigation: { c: '#2d5bff', hi: '#7fa4ff', lo: '#1738b8', k: '#224ce6' },
  Feedback: { c: '#18a4f2', hi: '#84d6ff', lo: '#0b6fc0', k: '#0b78cf' },
  Controls: { c: '#ff5a3d', hi: '#ffa08a', lo: '#c92d16', k: '#d93a1e' },
  Motion: { c: '#0fae6b', hi: '#62e2a7', lo: '#067a48', k: '#078552' },
  Actions: { c: '#7f8a99', hi: '#c6ced9', lo: '#4a5361', k: '#5d6875' },
  Forms: { c: '#0bb3a4', hi: '#66e5d8', lo: '#067a72', k: '#067d73' },
};

const EXHIBIT_PALETTE: Record<string, CardPalette> = {
  'safe-triangle': { c: '#2d5bff', hi: '#7fa4ff', lo: '#1738b8', k: '#224ce6' },
  'tooltip-warmup': { c: '#18a4f2', hi: '#84d6ff', lo: '#0b6fc0', k: '#0b78cf' },
  'drag-dead-zone': { c: '#ff5a3d', hi: '#ffa08a', lo: '#c92d16', k: '#d93a1e' },
  'interruptible-motion': { c: '#0fae6b', hi: '#62e2a7', lo: '#067a48', k: '#078552' },
  'generous-hit-targets': { c: '#8a4bff', hi: '#bf9bff', lo: '#5a22c9', k: '#7a3df0' },
  'undo-over-confirm': { c: '#7f8a99', hi: '#c6ced9', lo: '#4a5361', k: '#5d6875' },
  'optimistic-updates': { c: '#f2437f', hi: '#ff93b7', lo: '#b81a55', k: '#d42a68' },
  'forgiving-inputs': { c: '#0bb3a4', hi: '#66e5d8', lo: '#067a72', k: '#067d73' },
  'skeleton-screens': { c: '#5a4ae3', hi: '#9b90ff', lo: '#3526a8', k: '#5a4ae3' },
};

export function getCardTheme(exhibit: Pick<ExhibitMeta, 'slug' | 'category'>): CardTheme {
  const palette = EXHIBIT_PALETTE[exhibit.slug] ?? CATEGORY_DEFAULT_PALETTE[exhibit.category];
  return {
    ...palette,
    holo: CATEGORY_HOLO[exhibit.category],
  };
}
