import type { CardCategory, CardMeta } from './types';

export type Finish = 'rainbow' | 'diamond' | 'cosmos' | 'beam' | 'silk' | 'shards';

export type Hue =
  | 'Cobalt'
  | 'Sky'
  | 'Coral'
  | 'Emerald'
  | 'Violet'
  | 'Amber'
  | 'Rose'
  | 'Teal'
  | 'Indigo';

export interface CardPalette {
  /** Base card colour */
  c: string;
  /** Top bevel and highlight */
  hi: string;
  /** Lower shade and depth edge */
  lo: string;
  /** The only stop used for text and icons on white (4.5:1 or better) */
  k: string;
}

export interface CardTheme extends CardPalette {
  hue: Hue;
  finish: Finish;
}

export const CATEGORIES: readonly CardCategory[] = [
  'Navigation',
  'Feedback',
  'Controls',
  'Motion',
  'Actions',
  'Forms',
];

/** The finish says which category a card belongs to. */
export const CATEGORY_FINISH: Record<CardCategory, Finish> = {
  Navigation: 'rainbow',
  Motion: 'diamond',
  Feedback: 'cosmos',
  Controls: 'beam',
  Actions: 'silk',
  Forms: 'shards',
};

export const FINISH_NOTE: Record<Finish, string> = {
  rainbow: 'Diagonal prism over fine grooves',
  diamond: 'Faceted sparkle',
  cosmos: 'Star field over a nebula sweep',
  beam: 'Vertical pinstripes with a scanning beam',
  silk: 'Brushed diagonal sheen',
  shards: 'Cracked-ice mosaic',
};

/** The fixed palette. A new card picks one of these; it never invents a colour.
 *  None of them is grey: grey belongs to the Without card. */
export const PALETTE: Record<Hue, CardPalette> = {
  Cobalt: { c: '#2d5bff', hi: '#7fa4ff', lo: '#1738b8', k: '#224ce6' },
  Sky: { c: '#18a4f2', hi: '#84d6ff', lo: '#0b6fc0', k: '#0b78cf' },
  Coral: { c: '#ff5a3d', hi: '#ffa08a', lo: '#c92d16', k: '#d93a1e' },
  Emerald: { c: '#0fae6b', hi: '#62e2a7', lo: '#067a48', k: '#078552' },
  Violet: { c: '#8a4bff', hi: '#bf9bff', lo: '#5a22c9', k: '#7a3df0' },
  Amber: { c: '#f2a007', hi: '#ffd98a', lo: '#a85a00', k: '#9a5200' },
  Rose: { c: '#f2437f', hi: '#ff93b7', lo: '#b81a55', k: '#d42a68' },
  Teal: { c: '#0bb3a4', hi: '#66e5d8', lo: '#067a72', k: '#067d73' },
  Indigo: { c: '#5a4ae3', hi: '#9b90ff', lo: '#3526a8', k: '#5a4ae3' },
};

/** The colour identifies the card. */
const CARD_HUE: Record<string, Hue> = {
  'safe-triangle': 'Cobalt',
  'tooltip-warmup': 'Sky',
  'drag-dead-zone': 'Coral',
  'interruptible-motion': 'Emerald',
  'generous-hit-targets': 'Violet',
  'undo-over-confirm': 'Amber',
  'optimistic-updates': 'Rose',
  'forgiving-inputs': 'Teal',
  'skeleton-screens': 'Indigo',
};

const CATEGORY_HUE: Record<CardCategory, Hue> = {
  Navigation: 'Cobalt',
  Feedback: 'Sky',
  Controls: 'Coral',
  Motion: 'Emerald',
  Actions: 'Amber',
  Forms: 'Teal',
};

export function getCardTheme(card: Pick<CardMeta, 'slug' | 'category'>): CardTheme {
  const hue = CARD_HUE[card.slug] ?? CATEGORY_HUE[card.category];
  return {
    ...PALETTE[hue],
    hue,
    finish: CATEGORY_FINISH[card.category],
  };
}
