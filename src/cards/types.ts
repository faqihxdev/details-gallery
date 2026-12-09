export type CardCategory =
  | 'Navigation'
  | 'Feedback'
  | 'Forms'
  | 'Actions'
  | 'Controls'
  | 'Motion';

/** The card colours. Each has its stops in card-theme.ts. */
export type Hue =
  | 'Cobalt'
  | 'Sky'
  | 'Coral'
  | 'Emerald'
  | 'Violet'
  | 'Amber'
  | 'Rose'
  | 'Teal'
  | 'Indigo'
  | 'Lime'
  | 'Magenta'
  | 'Tangerine';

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
  /** The card's colour. No colour is used twice until every colour has been used once. */
  hue: Hue;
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
