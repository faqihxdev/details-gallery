import { apart, contrast, darkenFor, hexOf, isHex, lchOf } from './colour';
import type { CardCategory, CardMeta } from './types';

export type Finish = 'rainbow' | 'diamond' | 'cosmos' | 'beam' | 'silk' | 'shards';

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

/**
 * What makes a colour fit to be a card's. A card picks any colour it likes; these are the
 * limits it has to stay inside. Grey is out because grey is the Without card.
 */
export const COLOUR_RULES = {
  /** Least chroma: below this a colour reads as grey. */
  vivid: 0.1,
  /** Lightness of the base colour. Darker and the foil has nothing to light; lighter and
      the white name has nothing to stand on. */
  lightest: 0.82,
  darkest: 0.46,
  /** The white name sits on the shade, and text on white is set in the text stop. */
  nameContrast: 4.5,
  textContrast: 4.5,
  /** Least difference between two cards' colours, so each card can be told by its colour. */
  apart: 0.06,
} as const;

/** The stops a card does not give itself are worked out from its base colour. */
export function paletteOf(colour: CardMeta['colour']): CardPalette {
  const given = typeof colour === 'string' ? { c: colour } : colour;
  const base = lchOf(given.c);
  return {
    c: given.c,
    hi: given.hi ?? hexOf({ l: Math.min(0.92, base.l + 0.155), c: base.c * 0.7, h: base.h }),
    lo: given.lo ?? darkenFor(hexOf({ l: base.l - 0.15, c: base.c * 0.86, h: base.h }), 5),
    k: given.k ?? darkenFor(given.c, 4.6),
  };
}

/** The colour identifies the card (it names its own in meta.ts); the finish, its category. */
export function getCardTheme(card: Pick<CardMeta, 'colour' | 'category'>): CardTheme {
  return { ...paletteOf(card.colour), finish: CATEGORY_FINISH[card.category] };
}

export interface ColourCheck {
  /** The rule, as the design language states it. */
  rule: string;
  ok: boolean;
  /** What is wrong, as the build reports it. */
  problem: string;
  /** Whether the design language lists it. The stops a card works out always pass the others. */
  listed: boolean;
}

/** Each rule a card's colour has to keep, and whether this colour keeps it. Its stops must be hex. */
export function colourChecks(colour: CardMeta['colour']): ColourCheck[] {
  const R = COLOUR_RULES;
  const p = paletteOf(colour);
  const base = lchOf(p.c);
  const onShade = contrast(p.lo, '#ffffff');
  const onWhite = contrast(p.k, '#ffffff');
  return [
    {
      rule: 'Vivid, since grey is the Without card',
      ok: base.c >= R.vivid,
      problem: `${p.c} is too grey (chroma ${base.c.toFixed(2)}, at least ${R.vivid}); grey is the Without card`,
      listed: true,
    },
    {
      rule: 'Not too light',
      ok: base.l <= R.lightest,
      problem: `${p.c} is too light (lightness ${base.l.toFixed(2)}, at most ${R.lightest})`,
      listed: true,
    },
    {
      rule: 'Not too dark',
      ok: base.l >= R.darkest,
      problem: `${p.c} is too dark (lightness ${base.l.toFixed(2)}, at least ${R.darkest})`,
      listed: true,
    },
    {
      rule: 'Highlight lighter than the colour',
      ok: lchOf(p.hi).l > base.l,
      problem: `its highlight ${p.hi} is not lighter than ${p.c}`,
      listed: false,
    },
    {
      rule: 'Shade darker than the colour',
      ok: lchOf(p.lo).l < base.l,
      problem: `its shade ${p.lo} is not darker than ${p.c}`,
      listed: false,
    },
    {
      rule: `The white name stands out on the shade (${onShade.toFixed(1)}:1, at least ${R.nameContrast}:1)`,
      ok: onShade >= R.nameContrast,
      problem: `the white name does not stand out on its shade ${p.lo} (${onShade.toFixed(2)}:1, at least ${R.nameContrast}:1)`,
      listed: true,
    },
    {
      rule: `Text in its colour reads on white (${onWhite.toFixed(1)}:1, at least ${R.textContrast}:1)`,
      ok: onWhite >= R.textContrast,
      problem: `its text stop ${p.k} is too pale on white (${onWhite.toFixed(2)}:1, at least ${R.textContrast}:1)`,
      listed: true,
    },
  ];
}

/** Why a colour will not do as a card's colour. Empty when it will. */
export function colourProblems(colour: CardMeta['colour']): string[] {
  const given = typeof colour === 'string' ? { c: colour } : colour;
  const stops = Object.entries(given).filter(([, value]) => value !== undefined) as [string, string][];
  const bad = stops.filter(([, value]) => !isHex(value)).map(([stop, value]) => `${stop} "${value}" is not a six-digit hex colour`);
  if (bad.length) return bad;
  return colourChecks(colour)
    .filter((check) => !check.ok)
    .map((check) => check.problem);
}

/** The card whose colour is nearest this one, and how far apart they are. */
export function nearestCard<T extends { colour: CardMeta['colour'] }>(colour: string, cards: readonly T[]): { card: T; distance: number } | null {
  let best: { card: T; distance: number } | null = null;
  for (const card of cards) {
    const distance = apart(colour, paletteOf(card.colour).c);
    if (!best || distance < best.distance) best = { card, distance };
  }
  return best;
}

/** True when two cards' colours are too alike to tell the cards apart by. */
export const tooAlike = (a: CardMeta['colour'], b: CardMeta['colour']): boolean =>
  apart(paletteOf(a).c, paletteOf(b).c) < COLOUR_RULES.apart;
