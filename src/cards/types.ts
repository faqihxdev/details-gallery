export type CardCategory =
  | 'Navigation'
  | 'Feedback'
  | 'Forms'
  | 'Actions'
  | 'Controls'
  | 'Motion';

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
