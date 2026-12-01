export type ExhibitCategory =
  | 'Navigation'
  | 'Feedback'
  | 'Forms'
  | 'Actions'
  | 'Controls'
  | 'Motion';

export interface ExhibitA11yNotes {
  keyboard: string[];
  pointerAndTouch: string[];
  screenReader: string[];
  motion?: string;
}

export interface ExhibitMeta {
  slug: string;
  title: string;
  medium: string;
  category: ExhibitCategory;
  /** Short 1-sentence hook for gallery index cards and OG cards */
  cardSummary: string;
  /** Full placard body shown on the exhibit page */
  description: string;
  /** Concise meta description tuned for Google search snippets (~140-160 chars) */
  seoDescription: string;
  keywords: string[];
  doRule: string;
  dontRule: string;
  tryPrompt?: string;
  a11y: ExhibitA11yNotes;
  publishedAt: string;
  updatedAt: string;
}
