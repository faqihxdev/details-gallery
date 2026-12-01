export interface VariantMeta {
  id: string;
  name: string;
  model: 'Gemini 4 Neon' | 'Claude Fable 5.2';
  mode: 'light' | 'dark' | 'adaptive';
  tagline: string;
  rationale: string;
  /** Optional Google Fonts stylesheet URL for this variant's custom typefaces */
  googleFontsHref?: string;
}
