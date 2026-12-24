import type { PrincipleSlug } from '@/docs/principles';

export type CardCategory =
  | 'Navigation'
  | 'Feedback'
  | 'Forms'
  | 'Actions'
  | 'Controls'
  | 'Motion';

/**
 * The skill's groups, in its order: what an agent is building when the detail matters, so it can
 * read only the ones that match its screen.
 */
export const SKILL_GROUPS = [
  'Forms and fields',
  'Buttons and actions',
  'Dialogs, menus and popovers',
  'Pages, lists and search',
  'Loading, saving and status',
  'Motion',
] as const;

/**
 * A card's colour, as a six-digit hex. One colour is enough: the highlight, the shade and
 * the stop for text on white are worked out from it. A card may give any of them itself.
 * What a colour has to satisfy is in card-theme.ts.
 */
type CardColour = string | { c: string; hi?: string; lo?: string; k?: string };

interface CardA11yNotes {
  keyboard: string[];
  pointerAndTouch: string[];
  screenReader: string[];
  motion?: string;
}

interface CardPrinciple {
  slug: PrincipleSlug;
  /** One sentence on how this card shows it, which the description does not say and no other card could. */
  how: string;
}

export interface CardMeta {
  title: string;
  category: CardCategory;
  group: (typeof SKILL_GROUPS)[number];
  /** The card's own colour: any that is vivid, mid in lightness and unlike every other card's. */
  colour: CardColour;
  /** One-sentence hook for share images and search results */
  cardSummary: string;
  /** Body text shown in Notes on the card page */
  description: string;
  /** Concise meta description tuned for Google search snippets (~140-160 chars) */
  seoDescription: string;
  keywords: string[];
  doRule: string;
  dontRule: string;
  /** The one or two principles it is an example of, or none when no principle truly explains it. */
  principles: CardPrinciple[];
  a11y: CardA11yNotes;
  publishedAt: string;
  updatedAt: string;
}

/** A card in the deck. Its slug is the name of its folder in src/cards. */
export interface Card extends CardMeta {
  slug: string;
}
