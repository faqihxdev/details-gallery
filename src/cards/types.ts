export type CardCategory =
  | 'Navigation'
  | 'Feedback'
  | 'Forms'
  | 'Actions'
  | 'Controls'
  | 'Motion';

/**
 * The kind of detail: acting on what a person meant (Intent), showing what the app is doing
 * when it helps (Feedback), putting controls where hands and eyes can reach them (Layout), or
 * letting every action work from mouse, touch and keyboard alike (Input).
 * A new kind adds itself here and to FAMILIES in src/docs/site.ts; see /docs#choosing.
 */
export type CardFamily = 'Intent' | 'Feedback' | 'Layout' | 'Input';

/**
 * A card's colour, as a six-digit hex. One colour is enough: the highlight, the shade and
 * the stop for text on white are worked out from it. A card may give any of them itself.
 * What a colour has to satisfy is in card-theme.ts.
 */
export type CardColour = string | { c: string; hi?: string; lo?: string; k?: string };

export interface CardA11yNotes {
  keyboard: string[];
  pointerAndTouch: string[];
  screenReader: string[];
  motion?: string;
}

export interface CardMeta {
  slug: string;
  title: string;
  medium: string;
  category: CardCategory;
  family: CardFamily;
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
  a11y: CardA11yNotes;
  publishedAt: string;
  updatedAt: string;
}
